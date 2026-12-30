import { CATEGORIES, LEVELS } from '../../utils/categories.js';

// Fields of the create and edit course form. The admin also chooses the trainer.
export const courseFields = (trainers) => [
  { name: 'title', label: 'Title', required: true },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  ...(trainers ? [{ name: 'trainer', label: 'Trainer', type: 'select', required: true, options: trainers.map((t) => [t._id, t.name]) }] : []),
  { name: 'category', label: 'Category', type: 'select', required: true, half: true, options: Object.keys(CATEGORIES) },
  { name: 'level', label: 'Level', type: 'select', required: true, half: true, options: LEVELS, value: 'Beginner' },
  { name: 'duration', label: 'Duration', required: true, half: true, value: '8 weeks' },
  { name: 'fee', label: 'Fee in rupees', type: 'number', min: 0, required: true, half: true, value: 0, hint: 'Use 0 for a free course' },
  { name: 'syllabus', label: 'What students will learn', type: 'textarea', hint: 'One point on each line' },
  { name: 'minAttendance', label: 'Attendance needed for the certificate (%)', type: 'number', min: 0, max: 100, required: true, value: 75 },
  { name: 'requireAssignments', label: 'All assignments must be passed for the certificate', type: 'checkbox', value: true },
  { name: 'requireQuizzes', label: 'All quizzes must be passed for the certificate', type: 'checkbox' },
];
