
import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Plus,
  Edit3,
  Trash2,
  X,
  Eye,
  EyeOff,
  Upload,
  Image as ImageIcon,
} from 'lucide-react'

import {
  getAdminLessons,
  createLesson,
  updateLesson,
  deleteLesson,
} from '../../services/lessonService'

// Initial empty lesson form
const emptyLesson = {
  title: '',
  category: '',
  level: 'Beginner',
  duration: '10 min',
  description: '',
  content: '',
  image: '',
  isPublished: true,
}

// Admin Learning Content Management
function AdminLearningContent() {
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(emptyLesson)
  const [saving, setSaving] = useState(false)

  // Reference for the hidden image input
  const imageInputRef = useRef(null)

  // Load all lessons from database
  const loadLessons = async () => {
    try {
      setLoading(true)
      const data = await getAdminLessons()
      setLessons(data)
    } catch (error) {
      alert(
        error.response?.data?.message ||
        'Unable to load lessons. Please check admin login.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLessons()
  }, [])

  // Open modal to create a new lesson
  const openAddModal = () => {
    setEditingId(null)
    setFormData({ ...emptyLesson })
    setModalOpen(true)
  }

  // Open modal to edit existing lesson
  const openEditModal = (lesson) => {
    setEditingId(lesson._id)

    setFormData({
      title: lesson.title || '',
      category: lesson.category || '',
      level: lesson.level || 'Beginner',
      duration: lesson.duration || '10 min',
      description: lesson.description || '',
      content: lesson.content || '',
      image: lesson.image || '',
      isPublished: lesson.isPublished ?? true,
    })

    setModalOpen(true)
  }

  // Handle normal form input changes
  const handleChange = (event) => {
    const { name, value, type, checked } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  // Open device gallery / file picker
  const openImagePicker = () => {
    imageInputRef.current?.click()
  }

  // Upload selected image and convert it to Base64
  const handleImageUpload = (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    // Only allow image files
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file.')
      event.target.value = ''
      return
    }

    // Keep uploaded image within the existing API JSON limit
    const maxSize = 4 * 1024 * 1024

    if (file.size > maxSize) {
      alert('Image size must be 4 MB or less.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((previous) => ({
          ...previous,
          image: reader.result,
        }))
      }
    }

    reader.onerror = () => {
      alert('Unable to read this image. Please try another file.')
    }

    reader.readAsDataURL(file)

    // Allow selecting the same file again
    event.target.value = ''
  }

  // Remove selected image
  const removeImage = () => {
    setFormData((previous) => ({
      ...previous,
      image: '',
    }))

    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }
  }

  // Save new or updated lesson
  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)

      if (editingId) {
        await updateLesson(editingId, formData)
        alert('Lesson updated successfully.')
      } else {
        await createLesson(formData)
        alert('Lesson created successfully.')
      }

      setModalOpen(false)
      setFormData({ ...emptyLesson })
      setEditingId(null)

      await loadLessons()
    } catch (error) {
      alert(
        error.response?.data?.message ||
        'Unable to save lesson.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Delete lesson after confirmation
  const handleDelete = async (lesson) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${lesson.title}"?`
    )

    if (!confirmed) return

    try {
      await deleteLesson(lesson._id)

      setLessons((previous) =>
        previous.filter((item) => item._id !== lesson._id)
      )

      alert('Lesson deleted successfully.')
    } catch (error) {
      alert(
        error.response?.data?.message ||
        'Unable to delete lesson.'
      )
    }
  }

  // Toggle lesson publishing status
  const togglePublish = async (lesson) => {
    try {
      await updateLesson(lesson._id, {
        isPublished: !lesson.isPublished,
      })

      setLessons((previous) =>
        previous.map((item) =>
          item._id === lesson._id
            ? { ...item, isPublished: !item.isPublished }
            : item
        )
      )
    } catch (error) {
      alert(
        error.response?.data?.message ||
        'Unable to change publishing status.'
      )
    }
  }

  return (
    <div className="admin-page admin-learning-content">

      {/* Fixed Page Heading */}
      <div className="admin-page-heading admin-learning-content-header">
        <div>
          <h1>Learning Content Management</h1>
          <p>Create, edit, publish and manage learning materials.</p>
        </div>

        <BookOpen size={28} />
      </div>

      {/* Independently Scrollable Page Content */}
      <div className="admin-learning-content-scroll">

        {/* Content Toolbar */}
        <div className="admin-learning-toolbar">
          <div>
            <h2>Manage Lessons</h2>
            <p>{lessons.length} total learning materials</p>
          </div>

          <button
            className="admin-learning-add-button"
            type="button"
            onClick={openAddModal}
          >
            <Plus size={17} />
            Add Lesson
          </button>
        </div>

        {/* Lessons List */}
        {loading ? (
          <div className="admin-learning-empty">
            <div className="admin-learning-loading-icon">
              <BookOpen size={30} />
            </div>
            <h3>Loading learning materials...</h3>
            <p>Please wait while lessons are being loaded.</p>
          </div>
        ) : lessons.length === 0 ? (
          <div className="admin-learning-empty">
            <div className="admin-learning-loading-icon">
              <BookOpen size={34} />
            </div>
            <h3>No lessons added yet</h3>
            <p>Create your first learning material to get started.</p>

            <button
              className="admin-learning-add-button"
              type="button"
              onClick={openAddModal}
            >
              <Plus size={17} />
              Add First Lesson
            </button>
          </div>
        ) : (
          <div className="admin-learning-table-wrap">
            <table className="admin-learning-table">
              <thead>
                <tr>
                  <th>Lesson</th>
                  <th>Category</th>
                  <th>Level</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {lessons.map((lesson) => (
                  <tr key={lesson._id}>
                    <td>
                      <div className="admin-learning-lesson-title">
                        {lesson.image ? (
                          <img
                            src={lesson.image}
                            alt=""
                          />
                        ) : (
                          <div className="admin-learning-icon">
                            <BookOpen size={18} />
                          </div>
                        )}

                        <div>
                          <strong>{lesson.title}</strong>
                          <span>{lesson.description}</span>
                        </div>
                      </div>
                    </td>

                    <td>{lesson.category}</td>
                    <td>{lesson.level}</td>
                    <td>{lesson.duration}</td>

                    <td>
                      <button
                        type="button"
                        className={`admin-learning-status ${
                          lesson.isPublished
                            ? 'published'
                            : 'unpublished'
                        }`}
                        onClick={() => togglePublish(lesson)}
                        title="Click to change publishing status"
                      >
                        {lesson.isPublished ? (
                          <>
                            <Eye size={14} />
                            Published
                          </>
                        ) : (
                          <>
                            <EyeOff size={14} />
                            Draft
                          </>
                        )}
                      </button>
                    </td>

                    <td>
                      <div className="admin-learning-actions">
                        <button
                          type="button"
                          title="Edit lesson"
                          aria-label={`Edit ${lesson.title}`}
                          onClick={() => openEditModal(lesson)}
                        >
                          <Edit3 size={16} />
                        </button>

                        <button
                          type="button"
                          title="Delete lesson"
                          aria-label={`Delete ${lesson.title}`}
                          onClick={() => handleDelete(lesson)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Lesson Modal */}
      {modalOpen && (
        <div
          className="admin-learning-modal-overlay"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="admin-learning-modal"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal Heading */}
            <div className="admin-learning-modal-heading">
              <div>
                <h2>
                  {editingId ? 'Edit Lesson' : 'Create New Lesson'}
                </h2>
                <p>Enter the learning material details below.</p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {/* Lesson Form */}
            <form onSubmit={handleSubmit}>
              <div className="admin-learning-form-grid">

                <label>
                  Lesson Title *
                  <input
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    maxLength={150}
                    placeholder="e.g. Introduction to Cryptocurrency"
                  />
                </label>

                <label>
                  Category *
                  <input
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                    placeholder="e.g. Crypto Basics"
                  />
                </label>

                <label>
                  Difficulty Level
                  <select
                    name="level"
                    value={formData.level}
                    onChange={handleChange}
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </label>

                <label>
                  Duration
                  <input
                    name="duration"
                    value={formData.duration}
                    onChange={handleChange}
                    placeholder="e.g. 15 min"
                  />
                </label>

                {/* Image Upload and URL */}
                <div className="admin-learning-full-field admin-learning-image-section">

                  <label className="admin-learning-image-label">
                    Lesson Image
                  </label>

                  {/* Hidden device file picker */}
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    hidden
                  />

                  <div className="admin-learning-image-upload">
                    <button
                      type="button"
                      className="admin-learning-upload-button"
                      onClick={openImagePicker}
                    >
                      <Upload size={17} />
                      Upload Image
                    </button>

                    <span>Choose an image from your device (Max 4 MB)</span>
                  </div>

                  {/* Image URL option */}
                  <label className="admin-learning-image-url-label">
                    Or enter Image URL
                    <input
                      name="image"
                      value={
                        formData.image.startsWith('data:')
                          ? ''
                          : formData.image
                      }
                      onChange={handleChange}
                      placeholder="https://example.com/lesson-image.jpg"
                    />
                  </label>

                  {/* Image Preview */}
                  {formData.image && (
                    <div className="admin-learning-image-preview">
                      <img
                        src={formData.image}
                        alt="Lesson preview"
                      />

                      <button
                        type="button"
                        onClick={removeImage}
                        aria-label="Remove lesson image"
                        title="Remove image"
                      >
                        <X size={17} />
                        Remove Image
                      </button>
                    </div>
                  )}

                  {!formData.image && (
                    <div className="admin-learning-no-image">
                      <ImageIcon size={20} />
                      <span>No image selected</span>
                    </div>
                  )}
                </div>

                <label className="admin-learning-full-field">
                  Short Description *
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    required
                    rows={3}
                    placeholder="Briefly describe this lesson..."
                  />
                </label>

                <label className="admin-learning-full-field">
                  Full Lesson Content
                  <textarea
                    name="content"
                    value={formData.content}
                    onChange={handleChange}
                    rows={8}
                    placeholder="Write the complete educational lesson here..."
                  />
                </label>

                <label className="admin-learning-publish-checkbox">
                  <input
                    type="checkbox"
                    name="isPublished"
                    checked={formData.isPublished}
                    onChange={handleChange}
                  />
                  Publish lesson for users
                </label>
              </div>

              {/* Modal Action Buttons */}
              <div className="admin-learning-modal-actions">
                <button
                  type="button"
                  className="admin-learning-cancel"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-learning-save"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                    ? 'Save Changes'
                    : 'Create Lesson'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminLearningContent
