const fs = require('fs').promises;
const path = require('path');
const mongoose = require('mongoose');
const User = require('../../../models/User');
const {
  findAuthenticatedUser,
  ensureTutorProfile,
  resolveTutorIdentityIds,
} = require('../../../Controllers/authController');

const uploadDirectory = path.resolve(__dirname, '../../../uploads/class-materials');
const maxFileSize = 2 * 1024 * 1024;
const allowedFileTypes = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  '.xls': ['application/vnd.ms-excel'],
  '.xlsx': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  '.txt': ['text/plain'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.webp': ['image/webp'],
};

const validIds = (req) => mongoose.isValidObjectId(req.params.studentId)
  && mongoose.isValidObjectId(req.params.enrollmentId);

const getStudentEnrollment = async (req) => {
  const student = await User.findOne({ _id: req.params.studentId, role: 'student' });
  if (!student) return { error: { status: 404, message: 'Student or class not found.' } };

  const enrollment = student.enrollments.id(req.params.enrollmentId);
  if (!enrollment) return { error: { status: 404, message: 'Student or class not found.' } };
  if (enrollment.status !== 'active' || enrollment.paymentStatus !== 'paid') {
    return { error: { status: 409, message: 'Materials are available after the class is active and paid.' } };
  }

  return { student, enrollment };
};

exports.uploadClassMaterial = async (req, res) => {
  let savedFilePath = '';
  try {
    const tutorUser = await findAuthenticatedUser(req.user);
    if (!tutorUser || tutorUser.role !== 'tutor') {
      return res.status(403).json({ message: 'Only tutors can share class materials.' });
    }
    if (!validIds(req)) return res.status(400).json({ message: 'Invalid student or class ID.' });

    const tutor = await ensureTutorProfile(tutorUser);
    const { idSet } = await resolveTutorIdentityIds(tutorUser, tutor);
    const { student, enrollment, error } = await getStudentEnrollment(req);
    if (error) return res.status(error.status).json({ message: error.message });
    if (!idSet.has(String(enrollment.tutorId))) {
      return res.status(404).json({ message: 'Student or class not found.' });
    }

    const { fileName, mimeType, data } = req.body || {};
    const name = typeof fileName === 'string'
      ? fileName.replace(/\\/g, '/').split('/').pop().trim()
      : '';
    const extension = path.extname(name).toLowerCase();
    const acceptedMimeTypes = allowedFileTypes[extension];
    if (!name || name.length > 180 || !acceptedMimeTypes) {
      return res.status(400).json({ message: 'Choose a supported document with a file name up to 180 characters.' });
    }
    if (mimeType && mimeType !== 'application/octet-stream' && !acceptedMimeTypes.includes(mimeType)) {
      return res.status(400).json({ message: 'The file type does not match its extension.' });
    }
    if (typeof data !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data)) {
      return res.status(400).json({ message: 'The uploaded file data is invalid.' });
    }

    const buffer = Buffer.from(data, 'base64');
    if (buffer.length === 0 || buffer.length > maxFileSize) {
      return res.status(413).json({ message: 'Files cannot exceed 2 MB.' });
    }

    enrollment.materials.push({
      name,
      extension,
      mimeType: acceptedMimeTypes[0],
      size: buffer.length,
      uploadedAt: new Date(),
      uploadedBy: tutorUser._id,
    });
    const material = enrollment.materials[enrollment.materials.length - 1];
    await fs.mkdir(uploadDirectory, { recursive: true });
    const filePath = path.join(uploadDirectory, `${material._id}${extension}`);
    await fs.writeFile(filePath, buffer, { flag: 'wx' });
    savedFilePath = filePath;
    try {
      await student.save();
    } catch (error) {
      await fs.unlink(savedFilePath).catch(() => {});
      savedFilePath = '';
      throw error;
    }

    res.status(201).json({
      success: true,
      data: {
        material: {
          _id: String(material._id),
          name: material.name,
          mimeType: material.mimeType,
          size: material.size,
          uploadedAt: material.uploadedAt,
        },
      },
    });
  } catch (error) {
    if (savedFilePath) await fs.unlink(savedFilePath).catch(() => {});
    res.status(500).json({ message: 'Could not save the class material.', error: error.message });
  }
};

exports.downloadClassMaterial = async (req, res) => {
  try {
    const user = await findAuthenticatedUser(req.user);
    if (!user || !['student', 'tutor'].includes(user.role)) {
      return res.status(403).json({ message: 'Only a class student or tutor can access these materials.' });
    }
    if (!validIds(req) || !mongoose.isValidObjectId(req.params.materialId)) {
      return res.status(400).json({ message: 'Invalid student, class, or material ID.' });
    }

    const { student, enrollment, error } = await getStudentEnrollment(req);
    if (error) return res.status(error.status).json({ message: error.message });

    if (user.role === 'student' && String(user._id) !== String(student._id)) {
      return res.status(404).json({ message: 'Material not found.' });
    }
    if (user.role === 'tutor') {
      const tutor = await ensureTutorProfile(user);
      const { idSet } = await resolveTutorIdentityIds(user, tutor);
      if (!idSet.has(String(enrollment.tutorId))) {
        return res.status(404).json({ message: 'Material not found.' });
      }
    }

    const material = enrollment.materials.id(req.params.materialId);
    if (!material || !allowedFileTypes[material.extension]) {
      return res.status(404).json({ message: 'Material not found.' });
    }
    const filePath = path.join(uploadDirectory, `${material._id}${material.extension}`);
    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({ message: 'The material file is no longer available.' });
    }

    res.download(filePath, material.name, (error) => {
      if (error && !res.headersSent) {
        res.status(500).json({ message: 'Could not download the class material.' });
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Could not download the class material.', error: error.message });
  }
};
