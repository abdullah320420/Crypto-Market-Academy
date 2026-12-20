
import API from './api'

// Fetch all published learning lessons for users
export const getAllLessons = async () => {
  const response = await API.get('/lessons')
  return response.data.data
}

// Fetch completed lesson IDs for logged-in user
export const getLearningProgress = async () => {
  const response = await API.get('/lessons/progress')
  return response.data.data
}

// Mark lesson as completed
export const markLessonCompleted = async (lessonId) => {
  const response = await API.put(`/lessons/${lessonId}/complete`)
  return response.data.data
}

// ADMIN: Fetch all lessons including unpublished
export const getAdminLessons = async () => {
  const response = await API.get('/lessons/admin/all')
  return response.data.data
}

// ADMIN: Create a lesson
export const createLesson = async (lessonData) => {
  const response = await API.post('/lessons/admin', lessonData)
  return response.data
}

// ADMIN: Update a lesson
export const updateLesson = async (lessonId, lessonData) => {
  const response = await API.put(
    `/lessons/admin/${lessonId}`,
    lessonData
  )
  return response.data
}

// ADMIN: Delete a lesson
export const deleteLesson = async (lessonId) => {
  const response = await API.delete(`/lessons/admin/${lessonId}`)
  return response.data
}
