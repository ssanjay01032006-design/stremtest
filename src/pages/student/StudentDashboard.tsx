import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storage';
import { Course, Enrollment } from '../../types';
import {
  BookOpen,
  Play,
  Award,
  Lock,
  Clock,
  CheckCircle,
  ArrowRight,
  TrendingUp,
  Flame,
  Truck,
  Cake
} from 'lucide-react';
import { CertificateModal } from '../../components/course/CertificateModal';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [certModalCourse, setCertModalCourse] = useState<{ title: string; progress: number } | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem('strem_auth_token');
        const res = await fetch('/api/user/courses', {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.courses) && data.courses.length > 0) {
            const mapped = data.courses.map((c: any) => ({
              id: c.course_id || c.id,
              title: c.title,
              thumbnail: c.thumbnail || c.image || '/images/hero-cake.png',
              categoryName: c.tag || 'Masterclass',
              instructorName: 'Chef Anisha Arthur',
              totalDuration: c.total_duration || '2h 30m',
              lessonCount: c.lessons_count || 6,
              enrollment: {
                id: c.enrollment_id,
                courseId: c.course_id || c.id,
                userId: user.id,
                enrolledAt: c.activated_at || new Date().toISOString(),
                progress: Number(c.progress) || 0,
                completedLessonIds: Array.isArray(c.completed_lessons) ? c.completed_lessons : []
              }
            }));
            setEnrolledCourses(mapped);
            return;
          }
        }
      } catch (err) {
        console.warn('Could not load user courses from API:', err);
      }

      // Fallback to storageService
      const studentEnrollments = storageService.getStudentEnrollments(user.id);
      const allCourses = storageService.getCourses();
      const fallbackEnrolled = allCourses
        .filter(c => studentEnrollments.some(e => e.courseId === c.id))
        .map(c => {
          const enr = studentEnrollments.find(e => e.courseId === c.id)!;
          return {
            ...c,
            lessonCount: c.modules?.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) || 6,
            enrollment: enr
          };
        });
      setEnrolledCourses(fallbackEnrolled);
    };

    fetchDashboardData().finally(() => setLoading(false));
  }, [user]);

  // Calculate stats
  const totalCompletedLessons = enrolledCourses.reduce(
    (acc, c) => acc + (c.enrollment?.completedLessonIds?.length || 0),
    0
  );
  const completedCoursesCount = enrolledCourses.filter(c => c.enrollment?.progress === 100).length;
  const inProgressCourses = enrolledCourses.filter(c => (c.enrollment?.progress || 0) < 100);
  const recentCourse = enrolledCourses[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
      
      {/* Overview Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
        
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '1.6rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>Enrolled Courses</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--color-blush)', color: 'var(--color-berry)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BookOpen size={18} />
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 600, color: 'var(--color-plum)', lineHeight: 1 }}>
            {enrolledCourses.length}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-berry)', marginTop: '0.4rem', fontWeight: 500 }}>
            {inProgressCourses.length} in active progress
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '1.6rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>Lessons Completed</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--color-blush)', color: 'var(--color-berry)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={18} />
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 600, color: 'var(--color-plum)', lineHeight: 1 }}>
            {totalCompletedLessons}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
            Practiced step-by-step
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '1.6rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>Diplomas Earned</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--color-blush)', color: 'var(--color-berry)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Award size={18} />
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 600, color: 'var(--color-plum)', lineHeight: 1 }}>
            {completedCoursesCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
            Verified atelier certificate
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '1.6rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>Learning Streak</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--color-blush)', color: 'var(--color-berry)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Flame size={18} />
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 600, color: 'var(--color-plum)', lineHeight: 1 }}>
            4 Days
          </div>
          <div style={{ fontSize: '0.78rem', color: '#2E7D32', marginTop: '0.4rem', fontWeight: 500 }}>
            Consistent practice streak!
          </div>
        </div>

      </div>

      {/* Continue Learning Banner */}
      {recentCourse && (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '2rem',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            alignItems: 'center',
            gap: '2rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <img
              src={recentCourse.thumbnail}
              alt={recentCourse.title}
              style={{ width: '120px', height: '90px', borderRadius: 'var(--radius-md)', objectFit: 'cover', flexShrink: 0 }}
            />
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-berry)', fontWeight: 600, letterSpacing: '0.08em' }}>
                CURRENTLY ACTIVE COURSE
              </div>
              <h2 style={{ fontSize: '1.4rem', color: 'var(--color-plum)', margin: '0.3rem 0' }}>
                {recentCourse.title}
              </h2>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.8rem' }}>
                {recentCourse.instructorName} • {recentCourse.totalDuration}
              </div>

              {/* Progress Bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', width: '100%', maxWidth: '300px' }}>
                <div style={{ flex: 1, height: '8px', backgroundColor: 'var(--color-blush)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${recentCourse.enrollment.progress}%`,
                      height: '100%',
                      backgroundColor: 'var(--color-berry)',
                      borderRadius: '4px'
                    }}
                  />
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-plum)' }}>
                  {recentCourse.enrollment.progress}%
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {recentCourse.enrollment.progress === 100 ? (
              <button
                type="button"
                onClick={() => setCertModalCourse({ title: recentCourse.title, progress: 100 })}
                className="btn btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#FAF5EE',
                  borderColor: '#E2BA55',
                  color: '#5C1A29',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Award size={16} color="#C59B27" /> Download Certificate
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCertModalCourse({ title: recentCourse.title, progress: recentCourse.enrollment.progress })}
                className="btn btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#F7F7F7',
                  borderColor: '#E0E0E0',
                  color: '#757575',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                <Lock size={14} color="#9E9E9E" /> Certificate Locked ({recentCourse.enrollment.progress}%)
              </button>
            )}
            <Link to={`/learn/${recentCourse.id}`} className="btn btn-primary btn-lg" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Play size={16} fill="#FFF" /> Resume Lesson
            </Link>
          </div>
        </div>
      )}

      {/* Enrolled Courses Section */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.6rem', color: 'var(--color-plum)' }}>
            My Enrolled Courses ({enrolledCourses.length})
          </h2>
          <Link to="/courses" style={{ fontSize: '0.9rem', color: 'var(--color-berry)', fontWeight: 600 }}>
            Discover More Courses &rarr;
          </Link>
        </div>

        {enrolledCourses.length === 0 ? (
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '3.5rem 2rem', textAlign: 'center', border: '1px solid var(--border-subtle)' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'var(--color-blush)', color: 'var(--color-berry)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.2rem auto' }}>
              <BookOpen size={24} />
            </div>
            <h3 style={{ fontSize: '1.4rem', color: 'var(--color-plum)', marginBottom: '0.6rem' }}>No Courses Enrolled Yet</h3>
            <p style={{ color: 'var(--text-muted)', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
              Browse our course marketplace to enroll in your first cake baking or decorating masterclass.
            </p>
            <Link to="/courses" className="btn btn-primary">
              Explore Available Courses
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '2rem' }}>
            {enrolledCourses.map((c) => (
              <div key={c.id} className="cake-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ position: 'relative', height: '180px' }}>
                  <img src={c.thumbnail} alt={c.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', top: '12px', right: '12px', backgroundColor: 'rgba(255, 255, 255, 0.95)', padding: '0.2rem 0.6rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-plum)' }}>
                    {c.enrollment.progress}% Complete
                  </div>
                </div>

                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--color-berry)', fontWeight: 600, marginBottom: '0.4rem' }}>
                    {c.categoryName}
                  </div>
                  <h3 style={{ fontSize: '1.15rem', marginBottom: '0.8rem', lineHeight: 1.3 }}>
                    <Link to={`/learn/${c.id}`} style={{ color: 'var(--color-plum)' }}>
                      {c.title}
                    </Link>
                  </h3>

                  {/* Progress Bar */}
                  <div style={{ marginBottom: '1.2rem', marginTop: 'auto' }}>
                    <div style={{ height: '6px', backgroundColor: 'var(--color-blush)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${c.enrollment.progress}%`,
                          height: '100%',
                          backgroundColor: c.enrollment.progress === 100 ? '#2E7D32' : 'var(--color-berry)',
                          borderRadius: '3px'
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-light)', marginTop: '0.4rem' }}>
                      <span>{c.enrollment.completedLessonIds?.length || 0} of {c.lessonCount || 6} lessons</span>
                      <span>{c.enrollment.progress}%</span>
                    </div>
                  </div>

                  <Link to={`/learn/${c.id}`} className="btn btn-primary" style={{ width: '100%' }}>
                    {c.enrollment.progress === 100 ? 'Review Masterclass' : 'Continue Learning'} &rarr;
                  </Link>

                  {c.enrollment.progress === 100 ? (
                    <button
                      type="button"
                      onClick={() => setCertModalCourse({ title: c.title, progress: 100 })}
                      className="btn btn-secondary"
                      style={{
                        width: '100%',
                        marginTop: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.45rem',
                        fontSize: '0.82rem',
                        padding: '0.55rem 0.9rem',
                        backgroundColor: '#FAF5EE',
                        borderColor: '#E2BA55',
                        color: '#5C1A29',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      <Award size={15} color="#C59B27" /> Download Certificate
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCertModalCourse({ title: c.title, progress: c.enrollment.progress })}
                      className="btn btn-secondary"
                      style={{
                        width: '100%',
                        marginTop: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.45rem',
                        fontSize: '0.82rem',
                        padding: '0.55rem 0.9rem',
                        backgroundColor: '#F7F7F7',
                        borderColor: '#E0E0E0',
                        color: '#757575',
                        fontWeight: 500,
                        cursor: 'pointer'
                      }}
                    >
                      <Lock size={13} color="#9E9E9E" /> Certificate Locked ({c.enrollment.progress}%)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Certificate Modal */}
      {certModalCourse && (
        <CertificateModal
          isOpen={Boolean(certModalCourse)}
          onClose={() => setCertModalCourse(null)}
          courseTitle={certModalCourse.title}
          defaultName={user?.name || ''}
          progress={certModalCourse.progress}
        />
      )}

    </div>
  );
};
