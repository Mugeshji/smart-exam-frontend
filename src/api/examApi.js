import axiosInstance from './axiosInstance';

export const examApi = {
  addExam: (data) => axiosInstance.post('/api/exams', data),
  getAllExams: () => axiosInstance.get('/api/exams'),
  getExamById: (examId) => axiosInstance.get(`/api/exams/${examId}`),
  getExamsByTitle: (examTitle) =>
    axiosInstance.get(`/api/exams/title/${encodeURIComponent(examTitle)}`),
  getExamsBySubject: (subject) =>
    axiosInstance.get(`/api/exams/subject/${encodeURIComponent(subject)}`),
  getExamsByStatus: (status) =>
    axiosInstance.get(`/api/exams/status/${encodeURIComponent(status)}`),
  updateExam: (examId, data) => axiosInstance.put(`/api/exams/${examId}`, data),
  deleteExam: (examId) => axiosInstance.delete(`/api/exams/${examId}`),
  examExists: (examId) => axiosInstance.get(`/api/exams/${examId}/exists`),
};
