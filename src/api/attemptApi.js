import axiosInstance from './axiosInstance';

export const attemptApi = {
  startExam: (userId, examId) =>
    axiosInstance.post('/api/exam-attempts/start', null, {
      params: { userId, examId },
    }),
  getAllAttempts: () => axiosInstance.get('/api/exam-attempts'),
  getAttemptById: (attemptId) =>
    axiosInstance.get(`/api/exam-attempts/${attemptId}`),
  getAttemptsByStudent: (userId) =>
    axiosInstance.get(`/api/exam-attempts/student/${userId}`),
  getAttemptsByExam: (examId) =>
    axiosInstance.get(`/api/exam-attempts/exam/${examId}`),
  getAttemptByStudentAndExam: (userId, examId) =>
    axiosInstance.get(`/api/exam-attempts/student/${userId}/exam/${examId}`),
  getAttemptsByStatus: (status) =>
    axiosInstance.get(`/api/exam-attempts/status/${encodeURIComponent(status)}`),
  submitExam: (attemptId, obtainedMarks) =>
    axiosInstance.put(`/api/exam-attempts/${attemptId}/submit`, null, {
      params: { obtainedMarks },
    }),
  deleteAttempt: (attemptId) =>
    axiosInstance.delete(`/api/exam-attempts/${attemptId}`),
};
