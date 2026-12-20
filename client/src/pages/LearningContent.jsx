
// Render lesson articles with proper Markdown formatting
import ReactMarkdown from 'react-markdown'
import { useEffect, useState } from 'react'

// Read selected lesson information from Dashboard navigation
import { useLocation } from 'react-router-dom'

// Import lesson fetching and progress tracking services
import {
  getAllLessons,
  getLearningProgress,
  markLessonCompleted,
} from '../services/lessonService'

import {
  Search,
  BookOpen,
  GraduationCap,
  Clock,
  CheckCircle2,
  PlayCircle,
  TrendingUp,
  ShieldCheck,
  CandlestickChart,
  Layers,
  Target,
} from 'lucide-react'

const categories = [
  'All Topics',
  'Basics',
  'Technical Analysis',
  'Candlestick Patterns',
  'Chart Patterns',
  'ICT / SMC',
  'Risk Management',
  'Trading Strategies',
]

const levels = ['All Levels', 'Beginner', 'Intermediate', 'Advanced']

function LearningContent() {
  // Receive the selected lesson ID from Dashboard
  const location = useLocation()

  // Store lessons received from MongoDB
  const [lessons, setLessons] = useState([])

  // Store IDs of lessons completed by the logged-in user
  const [completedLessonIds, setCompletedLessonIds] = useState([])

  // Track the lesson currently being saved
  const [isMarkingComplete, setIsMarkingComplete] = useState(false)

  // Fetch learning lessons when the page loads
  useEffect(() => {
    const fetchLessons = async () => {
      try {
        const data = await getAllLessons()
        setLessons(data)
      } catch (error) {
        console.error('Unable to load learning lessons:', error)
      }
    }

    fetchLessons()
  }, [])

  // Fetch the logged-in user's learning progress
  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const data = await getLearningProgress()

        // Convert completed lesson IDs into strings
        setCompletedLessonIds(data.map((id) => String(id)))
      } catch (error) {
        console.error('Unable to load learning progress:', error)
      }
    }

    fetchProgress()
  }, [])

  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All Topics')
  const [activeLevel, setActiveLevel] = useState('All Levels')
  const [selectedLesson, setSelectedLesson] = useState(null)

  // Automatically open the lesson selected from Dashboard
  useEffect(() => {
    const selectedLessonId = location.state?.selectedLessonId

    console.log('Received lesson ID:', selectedLessonId)
    console.log('Available lessons:', lessons)

    if (selectedLessonId && lessons.length > 0) {
      const lesson = lessons.find(
        (item) => String(item._id) === String(selectedLessonId)
      )

      if (lesson) {
        setSelectedLesson(lesson)

        // Clear navigation state so the modal does not reopen on refresh
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        )
      }
    }
  }, [location.state, lessons])

  // Save lesson completion in MongoDB
  const handleMarkComplete = async () => {
    if (!selectedLesson || isMarkingComplete) return

    try {
      setIsMarkingComplete(true)

      const data = await markLessonCompleted(selectedLesson._id)

      // Update completed lesson IDs using the backend response
      setCompletedLessonIds(data.map((id) => String(id)))
    } catch (error) {
      console.error('Unable to mark lesson as completed:', error)
      alert('Unable to save lesson progress. Please try again.')
    } finally {
      setIsMarkingComplete(false)
    }
  }

  // Filter lessons according to search, category and difficulty
  const filteredLessons = lessons.filter((lesson) => {
    const matchesSearch =
      `${lesson.title} ${lesson.description} ${lesson.category}`
        .toLowerCase()
        .includes(search.toLowerCase())

    const matchesCategory =
      activeCategory === 'All Topics' || lesson.category === activeCategory

    const matchesLevel =
      activeLevel === 'All Levels' || lesson.level === activeLevel

    return matchesSearch && matchesCategory && matchesLevel
  })

  // Count completed lessons using their MongoDB IDs
  const completedLessons = lessons.filter((lesson) =>
    completedLessonIds.includes(String(lesson._id))
  ).length

  // Calculate overall learning progress percentage
  const completedPercentage = lessons.length
    ? Math.round((completedLessons / lessons.length) * 100)
    : 0

  return (
    <div className="learning-page">

      {/* Fixed Page Heading */}
      <div className="learning-heading">
        <div>
          <h1>Learning Content</h1>
          <p>Build your crypto trading knowledge step by step.</p>
        </div>

        <div className="learning-heading-icon">
          <GraduationCap size={27} />
        </div>
      </div>

      {/* Scrollable Learning Content starts here */}
      <div className="learning-scroll-content">

        {/* Progress Overview */}
        <section className="learning-progress-panel">
          <div className="learning-progress-top">
            <div>
              <span className="learning-label">Your Learning Progress</span>
              <h2>{completedPercentage}% <small>Completed</small></h2>
            </div>

            <div className="learning-progress-icon">
              <BookOpen size={25} />
            </div>
          </div>

          <div className="learning-progress-track">
            <div style={{ width: `${completedPercentage}%` }}></div>
          </div>

          <div className="learning-progress-details">
            <span>{completedLessons} completed articles</span>
            <span>{lessons.length} total articles</span>
          </div>
        </section>

        {/* Learning Statistics */}
        <div className="learning-stats-grid">
          <div className="learning-stat-card">
            <BookOpen size={20} />
            <span>Total Lessons</span>
            <strong>{lessons.length}</strong>
          </div>

          <div className="learning-stat-card">
            <CheckCircle2 size={20} />
            <span>Completed</span>
            <strong>{completedLessons}</strong>
          </div>

          <div className="learning-stat-card">
            <Clock size={20} />
            <span>Learning Levels</span>
            <strong>3</strong>
          </div>
        </div>

        {/* Search */}
        <section className="learning-search-section">
          <div>
            <h3>Explore Learning Materials</h3>
            <p>Find lessons and improve your trading knowledge.</p>
          </div>

          <div className="learning-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search lessons, topics..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </section>

        {/* Categories */}
        <section className="learning-filter-section">
          <h3>Categories</h3>

          <div className="learning-category-list">
            {categories.map((category) => (
              <button
                key={category}
                className={activeCategory === category ? 'active' : ''}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </section>

        {/* Difficulty Levels */}
        <section className="learning-filter-section">
          <h3>Difficulty Level</h3>

          <div className="learning-level-list">
            {levels.map((level) => (
              <button
                key={level}
                className={activeLevel === level ? 'active' : ''}
                onClick={() => setActiveLevel(level)}
              >
                {level}
              </button>
            ))}
          </div>
        </section>

        {/* Lessons */}
        <section className="learning-lessons-section">
          <div className="learning-lessons-heading">
            <div>
              <h3>Available Lessons</h3>
              <p>{filteredLessons.length} learning materials found</p>
            </div>
          </div>

          <div className="learning-lessons-grid">
            
{filteredLessons.map((lesson) => {
  const Icon = lesson.icon || BookOpen

  return (
    <article className="learning-lesson-card" key={lesson._id}>

      {/* Lesson Image */}
      {lesson.image ? (
        <div className="learning-lesson-image">
          <img
            src={lesson.image}
            alt={lesson.title}
          />
        </div>
      ) : (
        <div className="learning-lesson-image-placeholder">
          <Icon size={30} />
        </div>
      )}

      <div className="lesson-card-top">
        <div className="lesson-icon">
          <Icon size={23} />
        </div>

        {completedLessonIds.includes(String(lesson._id)) ? (
          <span className="lesson-completed">
            <CheckCircle2 size={13} /> Completed
          </span>
        ) : (
          <span className="lesson-level">{lesson.level}</span>
        )}
      </div>

      <span className="lesson-category">{lesson.category}</span>
      <h4>{lesson.title}</h4>
      <p>{lesson.description}</p>

      <div className="lesson-card-footer">
        <span>
          <Clock size={14} /> {lesson.duration}
        </span>

        <button onClick={() => setSelectedLesson(lesson)}>
          {completedLessonIds.includes(String(lesson._id))
            ? 'Review'
            : 'Start Learning'}
          <PlayCircle size={15} />
        </button>
      </div>
    </article>
  )
})}

          </div>

          {filteredLessons.length === 0 && (
            <div className="learning-empty-state">
              <Search size={30} />
              <h3>No lessons found</h3>
              <p>Try another search or change your filters.</p>
            </div>
          )}
        </section>

        {/* Lesson Preview */}
        {selectedLesson && (
          <div
            className="lesson-modal-backdrop"
            onClick={() => setSelectedLesson(null)}
          >
            <div
              className="lesson-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="lesson-modal-heading">
                <span>Lesson Preview</span>
                <button onClick={() => setSelectedLesson(null)}>✕</button>
              </div>

              <span className="lesson-category">
                {selectedLesson.category}
              </span>

              <h2>{selectedLesson.title}</h2>

{selectedLesson.image && (
  <div className="learning-modal-lesson-image">
    <img
      src={selectedLesson.image}
      alt={selectedLesson.title}
    />
  </div>
)}

              <p>{selectedLesson.description}</p>

              <div className="lesson-preview-info">
                <span>{selectedLesson.level}</span>
                <span>{selectedLesson.duration}</span>
              </div>

              {/* Display the full educational article saved in MongoDB */}
              <div className="lesson-preview-note">
                <BookOpen size={20} />

                <div className="lesson-article-content">
                  {selectedLesson.content ? (
                    <ReactMarkdown>
                      {selectedLesson.content}
                    </ReactMarkdown>
                  ) : (
                    <p>Full article is coming soon.</p>
                  )}
                </div>
              </div>

              {/* Mark the current lesson as completed */}
              {completedLessonIds.includes(String(selectedLesson._id)) ? (
                <button className="lesson-close-button" disabled>
                  <CheckCircle2 size={16} /> Lesson Completed
                </button>
              ) : (
                <button
                  className="lesson-close-button"
                  onClick={handleMarkComplete}
                  disabled={isMarkingComplete}
                >
                  {isMarkingComplete
                    ? 'Saving Progress...'
                    : 'Mark as Completed'}
                </button>
              )}

              <button
                className="lesson-close-button"
                onClick={() => setSelectedLesson(null)}
              >
                Close Preview
              </button>
            </div>
          </div>
        )}

      </div>
      {/* Scrollable Learning Content ends here */}

    </div>
  )
}

export default LearningContent
