import axiosInstance from './axiosInstance';

export const answerApi = {
  saveAnswer: (data) => axiosInstance.post('/api/student-answers', data),
  getAllAnswers: () => axiosInstance.get('/api/student-answers'),
  getAnswerById: (studentAnswerId) =>
    axiosInstance.get(`/api/student-answers/${studentAnswerId}`),
  getAnswersByAttempt: (attemptId) =>
    axiosInstance.get(`/api/student-answers/attempt/${attemptId}`),
  getAnswerByAttemptAndQuestion: (attemptId, questionId) =>
    axiosInstance.get(
      `/api/student-answers/attempt/${attemptId}/question/${questionId}`
    ),
  answerExists: (attemptId, questionId) =>
    axiosInstance.get(
      `/api/student-answers/attempt/${attemptId}/question/${questionId}/exists`
    ),
  getCorrectAnswers: (attemptId) =>
    axiosInstance.get(`/api/student-answers/attempt/${attemptId}/correct`),
  getIncorrectAnswers: (attemptId) =>
    axiosInstance.get(`/api/student-answers/attempt/${attemptId}/incorrect`),
  calculateObtainedMarks: (attemptId) =>
    axiosInstance.get(`/api/student-answers/attempt/${attemptId}/marks`),
  deleteAnswer: (studentAnswerId) =>
    axiosInstance.delete(`/api/student-answers/${studentAnswerId}`),
};
