import axiosInstance from './axiosInstance';

export const questionApi = {
  addQuestion: (data) => axiosInstance.post('/api/questions', data),
  getAllQuestions: () => axiosInstance.get('/api/questions'),
  getQuestionById: (questionId) => axiosInstance.get(`/api/questions/${questionId}`),
  searchQuestions: (keyword) =>
    axiosInstance.get('/api/questions/search', { params: { keyword } }),
  getQuestionsByAnswer: (answer) =>
    axiosInstance.get(`/api/questions/answer/${encodeURIComponent(answer)}`),
  updateQuestion: (questionId, data) =>
    axiosInstance.put(`/api/questions/${questionId}`, data),
  deleteQuestion: (questionId) => axiosInstance.delete(`/api/questions/${questionId}`),
  questionExists: (questionId) =>
    axiosInstance.get(`/api/questions/${questionId}/exists`),
};
