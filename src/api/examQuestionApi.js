import axiosInstance from './axiosInstance';

export const examQuestionApi = {
  getByExam: (examId) =>
    axiosInstance.get(`/api/exam-questions/exam/${examId}`),
  assignQuestion: (examId, questionId, marks = 1) =>
    axiosInstance.post('/api/exam-questions', null, {
      params: { examId, questionId, marks },
    }),
  removeQuestion: (examId, questionId) =>
    axiosInstance.delete(`/api/exam-questions/exam/${examId}/question/${questionId}`),
};
