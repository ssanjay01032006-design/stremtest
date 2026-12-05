import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { storageService } from '../../services/storage';
import { Course, Module, Lesson, SkillLevel, Category, ResourceAttachment } from '../../types';
import { ConfirmActionModal } from '../../components/admin/ConfirmActionModal';
import { LessonVideoUploadButton } from '../../components/admin/LessonVideoUploadButton';
import { computeTotalCourseDuration, parseDurationToSeconds } from '../../utils/videoDuration';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  BookOpen,
  Play,
  Layers,
  GraduationCap,
  Award,
  ChevronUp,
  ChevronDown,
  FileText,
  ChefHat,
  ArrowRight,
  Info,
  FolderTree,
  CheckCircle2,
  Paperclip,
  Upload,
  ExternalLink,
  ImagePlus,
  Edit
} from 'lucide-react';
import { optimizeAndUploadProductImage } from '../../services/ecommerceApi';

type EditTab = 'category' | 'overview' | 'about_outcomes' | 'assets' | 'curriculum';

export const AdminCourseEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id;

  const [activeTab, setActiveTab] = useState<EditTab>('category');

  const [categories, setCategories] = useState<Category[]>(() => storageService.getCategories());
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [newCategoryImage, setNewCategoryImage] = useState('/images/hero-cake.png');
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [pendingCategoryDelete, setPendingCategoryDelete] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<{
    type: 'module' | 'lesson';
    modId: string;
    lessonId?: string;
    label: string;
  } | null>(null);

  // Tab 1: Overview & Pricing State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [thumbnail, setThumbnail] = useState('/images/hero-cake.png');
  const [uploadingCourseThumb, setUploadingCourseThumb] = useState(false);
  const [uploadingCategoryThumb, setUploadingCategoryThumb] = useState(false);
  const courseThumbInputRef = useRef<HTMLInputElement | null>(null);
  const categoryThumbInputRef = useRef<HTMLInputElement | null>(null);
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat-1');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('All Levels');
  const [price, setPrice] = useState<number>(1);
  const [originalPrice, setOriginalPrice] = useState<number>(1499);
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [featured, setFeatured] = useState(false);
  const [totalDuration, setTotalDuration] = useState('2h 30m');

  // Tab 2: About & Outcomes State
  const [description, setDescription] = useState('');
  const [learningOutcomes, setLearningOutcomes] = useState<string[]>([]);
  const [prerequisites, setPrerequisites] = useState<string[]>([]);
  const [equipmentNeeded, setEquipmentNeeded] = useState<string[]>([]);

  // Downloadable Course Assets & Documents
  const [resources, setResources] = useState<ResourceAttachment[]>([]);
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [assetUploadError, setAssetUploadError] = useState<string | null>(null);
  const assetFileInputRef = useRef<HTMLInputElement | null>(null);

  // Tab 3: Curriculum State
  const [modules, setModules] = useState<Module[]>([]);
  const [courseDbId, setCourseDbId] = useState<string>('');
  const replacedDriveIdsRef = useRef<string[]>([]);

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetch('/api/categories')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (Array.isArray(data?.categories)) {
          setCategories(data.categories);
          storageService.setCategories(data.categories);
          if (!id && data.categories.length > 0) {
            setCategoryId((prev) =>
              data.categories.some((c: Category) => c.id === prev) ? prev : data.categories[0].id
            );
          }
        }
      })
      .catch(() => {});

    if (id) {
      fetch(`/api/courses/${encodeURIComponent(id)}?t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'include'
      })
        .then(res => (res.ok ? res.json() : null))
        .then(data => {
          const existing = data?.course || storageService.getCourseById(id);
          if (existing) {
            populateCourseFields(existing);
          }
        })
        .catch(() => {
          const existing = storageService.getCourseById(id);
          if (existing) {
            populateCourseFields(existing);
          }
        });
    } else {
      // Default initial module for new course
      setModules([
        {
          id: `mod-${Date.now()}-1`,
          courseId: 'new',
          title: 'Module 1: Foundations & Preparation',
          description: 'Essential equipment, base prep and recipe chemistry.',
          order: 1,
          lessons: [
            {
              id: `les-${Date.now()}-1`,
              moduleId: `mod-${Date.now()}-1`,
              title: 'Lesson 1: Introduction and Mise en Place',
              description: 'Setting up your workstation and balancing ingredients.',
              videoReference: '',
              duration: '15:00',
              isPreview: true,
              status: 'published',
              order: 1
            }
          ]
        }
      ]);
    }
  }, [id]);

  const populateCourseFields = (existing: Course) => {
    if (existing.id) {
      setCourseDbId(existing.id);
    }
    setTitle(existing.title || '');
    setSlug(existing.slug || '');
    setShortDescription(existing.shortDescription || existing.short_description || '');
    setDescription(existing.description || '');
    setThumbnail(existing.thumbnail || '/images/hero-cake.png');
    setCategoryId(existing.categoryId || existing.category_id || categories[0]?.id || 'cat-1');
    setSkillLevel(existing.skillLevel || existing.skill_level || 'All Levels');
    setPrice(Number(existing.price) || 499);
    setOriginalPrice(Number(existing.originalPrice || existing.original_price) || 1499);
    setStatus(existing.status === 'published' ? 'published' : 'draft');
    setFeatured(Boolean(existing.featured));
    setTotalDuration(existing.totalDuration || existing.total_duration || '2h 30m');
    setModules(existing.modules || []);

    // Outcomes & About Details
    const outcomes = existing.learningOutcomes || (existing as any).learning_outcomes;
    if (Array.isArray(outcomes)) {
      setLearningOutcomes(outcomes);
    }

    if (Array.isArray(existing.prerequisites)) {
      setPrerequisites(existing.prerequisites);
    }

    const equip = existing.equipmentNeeded || (existing as any).equipment_needed;
    if (Array.isArray(equip)) {
      setEquipmentNeeded(equip);
    }

    if (Array.isArray(existing.resources)) {
      setResources(existing.resources);
    }
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (isNew) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
    }
  };

  const scrollToSection = (tab: EditTab, elementId: string) => {
    setActiveTab(tab);
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCreateInlineCategory = async () => {
    const trimmedName = newCategoryName.trim();
    if (!trimmedName) {
      setCategoryError('Please enter a category name.');
      return;
    }
    setCreatingCategory(true);
    setCategoryError(null);

    const catSlug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    try {
      const token = localStorage.getItem('strem_auth_token');
      const isEditingCat = Boolean(editingCategoryId);
      const endpoint = isEditingCat ? `/api/admin/categories/${editingCategoryId}` : '/api/admin/categories';
      const method = isEditingCat ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          name: trimmedName,
          slug: catSlug,
          description: newCategoryDesc.trim() || `${trimmedName} masterclasses and techniques.`,
          image: newCategoryImage.trim() || '/images/hero-cake.png'
        })
      });

      let savedCat: Category | null = null;
      if (res.ok) {
        const data = await res.json();
        savedCat = data.category || null;
      }

      if (!savedCat) {
        const nowIso = new Date().toISOString();
        savedCat = {
          id: editingCategoryId || `cat-${Date.now()}`,
          name: trimmedName,
          slug: catSlug,
          description: newCategoryDesc.trim() || `${trimmedName} masterclasses and techniques.`,
          image: newCategoryImage.trim() || '/images/hero-cake.png',
          courseCount: 0,
          status: 'active',
          createdAt: nowIso,
          updatedAt: nowIso
        };
      }

      const finalCat: Category = savedCat;
      const updatedList = isEditingCat
        ? categories.map((c) => (c.id === finalCat.id ? finalCat : c))
        : [...categories, finalCat];
      setCategories(updatedList);
      storageService.setCategories(updatedList);
      setCategoryId(finalCat.id);
      setNewCategoryName('');
      setNewCategoryDesc('');
      setNewCategoryImage('/images/hero-cake.png');
      setEditingCategoryId(null);
      setShowNewCategoryForm(false);
    } catch (err: any) {
      setCategoryError(err?.message || 'Could not save category.');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleStartEditCategory = (cat: Category) => {
    setEditingCategoryId(cat.id);
    setNewCategoryName(cat.name || '');
    setNewCategoryDesc(cat.description || '');
    setNewCategoryImage(cat.image || '/images/hero-cake.png');
    setCategoryError(null);
    setShowNewCategoryForm(true);
  };

  const handleConfirmDeleteCategory = async () => {
    if (!pendingCategoryDelete) return;
    setDeletingCategory(true);
    setCategoryError(null);
    try {
      const token = localStorage.getItem('strem_auth_token');
      const res = await fetch(`/api/admin/categories/${encodeURIComponent(pendingCategoryDelete.id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || 'Failed to delete category.');
      }

      const remaining = categories.filter((c) => c.id !== pendingCategoryDelete.id);
      setCategories(remaining);
      storageService.setCategories(remaining);
      if (categoryId === pendingCategoryDelete.id) {
        setCategoryId(remaining[0]?.id || '');
      }
      if (editingCategoryId === pendingCategoryDelete.id) {
        setEditingCategoryId(null);
        setShowNewCategoryForm(false);
      }
      setPendingCategoryDelete(null);
    } catch (err: any) {
      setCategoryError(err?.message || 'Could not delete category.');
      setPendingCategoryDelete(null);
    } finally {
      setDeletingCategory(false);
    }
  };

  const handleUploadThumbnailImage = async (file: File, target: 'course' | 'category') => {
    const setLoading = target === 'course' ? setUploadingCourseThumb : setUploadingCategoryThumb;
    setLoading(true);
    try {
      const result = await optimizeAndUploadProductImage(file);
      if (target === 'course') {
        setThumbnail(result.url);
      } else {
        setNewCategoryImage(result.url);
      }
    } catch (err: any) {
      alert(err?.message || 'Failed to upload thumbnail image.');
    } finally {
      setLoading(false);
    }
  };

  // Course Asset / Document Handlers
  const handleUploadAssetFile = async (file: File) => {
    setAssetUploadError(null);
    if (file.size > 15 * 1024 * 1024) {
      setAssetUploadError('File size must be under 15 MB.');
      return;
    }

    setUploadingAsset(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });

      const token = localStorage.getItem('strem_auth_token');
      const res = await fetch('/api/admin/upload-document', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          dataUrl,
          filename: file.name,
          contentType: file.type || 'application/octet-stream'
        })
      });

      const data = await res.json();
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || 'Failed to upload asset.');
      }

      const defaultTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() || file.name;
      const newAsset: ResourceAttachment = {
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: defaultTitle,
        type: data.type || 'pdf',
        size: data.sizeFormatted || 'Document',
        url: data.url
      };
      setResources((prev) => [...prev, newAsset]);
    } catch (err: any) {
      setAssetUploadError(err?.message || 'Could not upload document.');
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleAddExternalAsset = () => {
    setAssetUploadError(null);
    setResources((prev) => [
      ...prev,
      {
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: '',
        type: 'pdf',
        size: 'PDF Guide',
        url: ''
      }
    ]);
  };

  const handleAssetChange = (index: number, patch: Partial<ResourceAttachment>) => {
    setResources((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };

  const handleMoveAsset = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === resources.length - 1) return;
    const updated = [...resources];
    const swapIdx = direction === 'up' ? index - 1 : index + 1;
    [updated[index], updated[swapIdx]] = [updated[swapIdx], updated[index]];
    setResources(updated);
  };

  const handleRemoveAsset = (index: number) => {
    setResources((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Outcome Handlers
  const handleOutcomeChange = (index: number, value: string) => {
    const updated = [...learningOutcomes];
    updated[index] = value;
    setLearningOutcomes(updated);
  };

  const handleAddOutcome = (initialText?: string) => {
    setLearningOutcomes([
      ...learningOutcomes,
      initialText || ''
    ]);
  };

  const handleRemoveOutcome = (index: number) => {
    setLearningOutcomes(learningOutcomes.filter((_, i) => i !== index));
  };

  const handleMoveOutcome = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= learningOutcomes.length) return;
    const updated = [...learningOutcomes];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setLearningOutcomes(updated);
  };

  // Prerequisites Handlers
  const handlePrereqChange = (index: number, value: string) => {
    const updated = [...prerequisites];
    updated[index] = value;
    setPrerequisites(updated);
  };

  const handleAddPrereq = (initialText?: string) => {
    setPrerequisites([...prerequisites, initialText || '']);
  };

  const handleRemovePrereq = (index: number) => {
    setPrerequisites(prerequisites.filter((_, i) => i !== index));
  };

  const handleMovePrereq = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= prerequisites.length) return;
    const updated = [...prerequisites];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setPrerequisites(updated);
  };

  // Equipment Handlers
  const handleEquipmentChange = (index: number, value: string) => {
    const updated = [...equipmentNeeded];
    updated[index] = value;
    setEquipmentNeeded(updated);
  };

  const handleAddEquipment = (initialText?: string) => {
    setEquipmentNeeded([...equipmentNeeded, initialText || '']);
  };

  const handleRemoveEquipment = (index: number) => {
    setEquipmentNeeded(equipmentNeeded.filter((_, i) => i !== index));
  };

  const handleMoveEquipment = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= equipmentNeeded.length) return;
    const updated = [...equipmentNeeded];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setEquipmentNeeded(updated);
  };

  // Module & Lesson Handlers
  const handleAddModule = () => {
    const newMod: Module = {
      id: `mod-${Date.now()}`,
      courseId: courseDbId || id || 'new',
      title: `Module ${modules.length + 1}: Advanced Finishing`,
      description: 'Technique drills and composition finishing.',
      order: modules.length + 1,
      lessons: [
        {
          id: `les-${Date.now()}`,
          moduleId: `mod-${Date.now()}`,
          title: 'Lesson 1: Essential Method',
          description: 'Hands-on practice instructions.',
          videoReference: '',
          duration: '14:20',
          isPreview: false,
          status: 'published',
          order: 1
        }
      ]
    };
    setModules([...modules, newMod]);
  };

  const handleRemoveModule = (modId: string) => {
    const target = modules.find(m => m.id === modId);
    setPendingRemoval({
      type: 'module',
      modId,
      label: target?.title || 'this module'
    });
  };

  const handleMoveModule = (mIdx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? mIdx - 1 : mIdx + 1;
    setModules((prev) => {
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const updated = [...prev];
      const temp = updated[mIdx];
      updated[mIdx] = updated[targetIdx];
      updated[targetIdx] = temp;
      return updated.map((m, idx) => ({ ...m, order: idx + 1 }));
    });
  };

  const handleMoveLesson = (mIdx: number, lIdx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? lIdx - 1 : lIdx + 1;
    setModules((prev) =>
      prev.map((m, mi) => {
        if (mi !== mIdx) return m;
        const list = [...(m.lessons || [])];
        if (targetIdx < 0 || targetIdx >= list.length) return m;
        const temp = list[lIdx];
        list[lIdx] = list[targetIdx];
        list[targetIdx] = temp;
        return {
          ...m,
          lessons: list.map((l, idx) => ({ ...l, order: idx + 1 }))
        };
      })
    );
  };

  const handleAddLesson = (modId: string) => {
    setModules(modules.map(m => {
      if (m.id !== modId) return m;
      const newLesson: Lesson = {
        id: `les-${Date.now()}`,
        moduleId: modId,
        title: `Lesson ${m.lessons.length + 1}: Technique Drill`,
        description: 'Step-by-step guidance.',
        videoReference: '',
        duration: '12:00',
        isPreview: false,
        status: 'published',
        order: m.lessons.length + 1
      };
      return { ...m, lessons: [...m.lessons, newLesson] };
    }));
  };

  const handleRemoveLesson = (modId: string, lessonId: string) => {
    const mod = modules.find(m => m.id === modId);
    const les = mod?.lessons.find(l => l.id === lessonId);
    setPendingRemoval({
      type: 'lesson',
      modId,
      lessonId,
      label: les?.title || 'this lesson'
    });
  };

  const confirmCurriculumRemoval = () => {
    if (!pendingRemoval) return;
    if (pendingRemoval.type === 'module') {
      setModules(modules.filter(m => m.id !== pendingRemoval.modId));
    } else if (pendingRemoval.lessonId) {
      setModules(
        modules.map(m =>
          m.id === pendingRemoval.modId
            ? { ...m, lessons: m.lessons.filter(l => l.id !== pendingRemoval.lessonId) }
            : m
        )
      );
    }
    setPendingRemoval(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const selectedCategoryObj = categories.find(c => c.id === categoryId);

    const cleanOutcomes = learningOutcomes.map(s => s.trim()).filter(Boolean);
    const cleanPrereqs = prerequisites.map(s => s.trim()).filter(Boolean);
    const cleanEquip = equipmentNeeded.map(s => s.trim()).filter(Boolean);

    const targetCourseId = courseDbId || id;
    const totalLessonCount = modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0);
    const computedDuration = computeTotalCourseDuration(modules);
    const effectiveTotalDuration =
      computedDuration && computedDuration !== '0m' ? computedDuration : totalDuration;

    const allLessons = modules.flatMap((m) => m.lessons || []);
    const previewLesson = allLessons.find((l) => l.isPreview && l.videoReference && l.videoReference.trim() !== '');
    const syncedPreviewMedia = previewLesson ? previewLesson.videoReference : '';

    const courseData: Partial<Course> & { title: string } = {
      id: targetCourseId || undefined,
      title,
      slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      shortDescription,
      description,
      thumbnail,
      previewMedia: syncedPreviewMedia,
      categoryId,
      categoryName: selectedCategoryObj?.name || 'Cake Baking',
      skillLevel,
      price: Number(price) || 499,
      originalPrice: Number(originalPrice) || 1499,
      status,
      featured,
      totalDuration: effectiveTotalDuration,
      moduleCount: modules.length,
      lessonCount: totalLessonCount,
      learningOutcomes: cleanOutcomes,
      prerequisites: cleanPrereqs,
      equipmentNeeded: cleanEquip,
      resources: resources
        .filter((r) => r.url.trim() !== '')
        .map((r) => ({ ...r, title: r.title.trim() || 'Course Resource', url: r.url.trim() })),
      modules: modules.map((m, mIdx) => ({
        ...m,
        order: mIdx + 1,
        lessons: (m.lessons || []).map((l, lIdx) => ({
          ...l,
          order: lIdx + 1
        }))
      }))
    };

    // Immediate local cache
    storageService.saveCourse(courseData);

    try {
      const token = localStorage.getItem('strem_auth_token');
      const url = targetCourseId ? `/api/admin/courses/${targetCourseId}` : '/api/admin/courses';
      const method = targetCourseId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          ...courseData,
          id: targetCourseId,
          modulesCount: modules.length,
          lessonsCount: totalLessonCount,
          learning_outcomes: cleanOutcomes,
          equipment_needed: cleanEquip,
          driveIdsToDelete: Array.from(new Set(replacedDriveIdsRef.current))
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error || `Server responded with HTTP ${res.status}`);
      }
      replacedDriveIdsRef.current = [];
      const savedJson = await res.json().catch(() => null);
      if (savedJson?.course) {
        storageService.saveCourse(savedJson.course);
      }
    } catch (err) {
      console.error('Failed to sync course to Neon database:', err);
      alert('Note: Changes saved locally. Server sync notice: ' + ((err as any)?.message || 'Unknown error'));
    } finally {
      setIsSaving(false);
      navigate('/admin/courses');
    }
  };

  return (
    <div style={{ maxWidth: '980px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.8rem', paddingBottom: '3rem' }}>
      
      {/* Top Action Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <Link to="/admin/courses" style={{ color: 'var(--color-plum)', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem', fontWeight: 500 }}>
            <ArrowLeft size={18} /> Back to Courses
          </Link>
          <span style={{ color: 'var(--border-subtle)' }}>|</span>
          <h1 style={{ fontSize: '1.6rem', color: 'var(--color-plum)', fontWeight: 600, margin: 0 }}>
            {isNew ? 'Create New Masterclass' : `Edit: ${title || 'Masterclass'}`}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {!isNew && slug && (
            <Link
              to={`/courses/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
            >
              <span>View Live Course</span>
            </Link>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: isSaving ? 0.7 : 1 }}
          >
            <Save size={16} /> {isSaving ? 'Saving...' : 'Save Masterclass'}
          </button>
        </div>
      </div>

      {/* Segmented Top Tab Navigation */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '0.6rem',
          backgroundColor: '#FFFFFF',
          padding: '0.5rem',
          borderRadius: '16px',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        {/* Step 1: Course Category */}
        <button
          type="button"
          onClick={() => scrollToSection('category', 'section-category')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem',
            padding: '0.85rem 0.9rem',
            borderRadius: '12px',
            border: 'none',
            cursor: 'pointer',
            backgroundColor: activeTab === 'category' ? 'var(--color-berry)' : 'transparent',
            color: activeTab === 'category' ? '#FFFFFF' : 'var(--color-plum)',
            fontWeight: 600,
            fontSize: '0.9rem',
            transition: 'all 0.2s ease'
          }}
        >
          <FolderTree size={17} />
          <span>1. Course Category</span>
        </button>

        {/* Step 2: Overview & Pricing */}
        <button
          type="button"
          onClick={() => scrollToSection('overview', 'section-overview')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem',
            padding: '0.85rem 0.9rem',
            borderRadius: '12px',
            border: 'none',
            cursor: 'pointer',
            backgroundColor: activeTab === 'overview' ? 'var(--color-berry)' : 'transparent',
            color: activeTab === 'overview' ? '#FFFFFF' : 'var(--color-plum)',
            fontWeight: 600,
            fontSize: '0.9rem',
            transition: 'all 0.2s ease'
          }}
        >
          <BookOpen size={17} />
          <span>2. Overview &amp; Pricing</span>
        </button>

        {/* Step 3: About & Outcomes */}
        <button
          type="button"
          onClick={() => scrollToSection('about_outcomes', 'section-about')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem',
            padding: '0.85rem 0.9rem',
            borderRadius: '12px',
            border: 'none',
            cursor: 'pointer',
            backgroundColor: activeTab === 'about_outcomes' ? 'var(--color-berry)' : 'transparent',
            color: activeTab === 'about_outcomes' ? '#FFFFFF' : 'var(--color-plum)',
            fontWeight: 600,
            fontSize: '0.9rem',
            transition: 'all 0.2s ease',
            position: 'relative'
          }}
        >
          <GraduationCap size={17} />
          <span>3. About &amp; Outcomes</span>
          <span
            style={{
              fontSize: '0.72rem',
              padding: '0.15rem 0.55rem',
              borderRadius: '999px',
              backgroundColor: activeTab === 'about_outcomes' ? 'rgba(255,255,255,0.25)' : 'var(--color-cream)',
              color: activeTab === 'about_outcomes' ? '#FFFFFF' : 'var(--color-berry)',
              fontWeight: 700
            }}
          >
            {learningOutcomes.length}
          </span>
        </button>

        {/* Step 4: Assets & Docs */}
        <button
          type="button"
          onClick={() => scrollToSection('assets', 'section-assets')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem',
            padding: '0.85rem 0.9rem',
            borderRadius: '12px',
            border: 'none',
            cursor: 'pointer',
            backgroundColor: activeTab === 'assets' ? 'var(--color-berry)' : 'transparent',
            color: activeTab === 'assets' ? '#FFFFFF' : 'var(--color-plum)',
            fontWeight: 600,
            fontSize: '0.9rem',
            transition: 'all 0.2s ease'
          }}
        >
          <Paperclip size={17} />
          <span>4. Assets &amp; Docs</span>
          <span
            style={{
              fontSize: '0.72rem',
              padding: '0.15rem 0.55rem',
              borderRadius: '999px',
              backgroundColor: activeTab === 'assets' ? 'rgba(255,255,255,0.25)' : 'var(--color-cream)',
              color: activeTab === 'assets' ? '#FFFFFF' : 'var(--color-berry)',
              fontWeight: 700
            }}
          >
            {resources.length}
          </span>
        </button>

        {/* Step 5: Curriculum */}
        <button
          type="button"
          onClick={() => scrollToSection('curriculum', 'section-curriculum')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem',
            padding: '0.85rem 0.9rem',
            borderRadius: '12px',
            border: 'none',
            cursor: 'pointer',
            backgroundColor: activeTab === 'curriculum' ? 'var(--color-berry)' : 'transparent',
            color: activeTab === 'curriculum' ? '#FFFFFF' : 'var(--color-plum)',
            fontWeight: 600,
            fontSize: '0.9rem',
            transition: 'all 0.2s ease'
          }}
        >
          <Layers size={17} />
          <span>5. Curriculum ({modules.length})</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

        {/* =========================================================================
            SECTION 1: COURSE CATEGORY (CHOOSE EXISTING OR ADD NEW INLINE)
            ========================================================================= */}
        <div id="section-category" style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '2rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <FolderTree size={20} color="var(--color-berry)" />
                <h3 style={{ fontSize: '1.25rem', color: 'var(--color-plum)', margin: 0, fontWeight: 600 }}>
                  1. Course Category
                </h3>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
                Choose an existing course category below or add a new category before proceeding.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowNewCategoryForm((prev) => {
                  const next = !prev;
                  if (!next) {
                    setEditingCategoryId(null);
                    setNewCategoryName('');
                    setNewCategoryDesc('');
                    setNewCategoryImage('/images/hero-cake.png');
                  }
                  return next;
                });
                setCategoryError(null);
              }}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', borderColor: 'var(--color-berry)', color: 'var(--color-berry)', whiteSpace: 'nowrap' }}
            >
              <Plus size={16} /> {showNewCategoryForm ? (editingCategoryId ? 'Cancel Edit' : 'Cancel New Category') : 'Add New Category'}
            </button>
          </div>

          {showNewCategoryForm && (
            <div style={{ marginBottom: '1.5rem', padding: '1.25rem', borderRadius: '14px', backgroundColor: '#FFF8F6', border: '1px dashed #E6C7CE', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {categoryError && (
                <div style={{ fontSize: '0.84rem', color: '#C62828', fontWeight: 600 }}>{categoryError}</div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.3rem' }}>
                    New Category Name *
                  </label>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="e.g. Artisanal Breads"
                    className="input-field"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.3rem' }}>
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={newCategoryDesc}
                    onChange={(e) => setNewCategoryDesc(e.target.value)}
                    placeholder="e.g. Sourdough, brioche, and laminated pastries"
                    className="input-field"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.3rem' }}>
                    Category Thumbnail URL
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="text"
                      value={newCategoryImage}
                      onChange={(e) => setNewCategoryImage(e.target.value)}
                      placeholder="/images/hero-cake.png"
                      className="input-field"
                      style={{ flex: 1 }}
                    />
                    <input
                      ref={categoryThumbInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadThumbnailImage(file, 'category');
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingCategoryThumb}
                      onClick={() => categoryThumbInputRef.current?.click()}
                      title="Upload category thumbnail from device"
                      className="btn btn-secondary"
                      style={{
                        padding: '0.62rem 0.78rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        opacity: uploadingCategoryThumb ? 0.6 : 1
                      }}
                    >
                      <ImagePlus size={18} color="var(--color-berry)" />
                    </button>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button
                  type="button"
                  disabled={creatingCategory}
                  onClick={handleCreateInlineCategory}
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.6rem 1.25rem', fontSize: '0.88rem' }}
                >
                  <Plus size={15} />{' '}
                  {creatingCategory
                    ? editingCategoryId
                      ? 'Saving Category...'
                      : 'Creating Category...'
                    : editingCategoryId
                    ? 'Save Category Changes'
                    : 'Save & Select Category'}
                </button>
              </div>
            </div>
          )}

          {/* Category Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
            {categories.map((c) => {
              const selected = categoryId === c.id;
              return (
                <div
                  key={c.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setCategoryId(c.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setCategoryId(c.id);
                    }
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '0.85rem',
                    borderRadius: '14px',
                    border: selected ? '2px solid var(--color-berry)' : '1px solid var(--border-subtle)',
                    backgroundColor: selected ? '#FFF5F6' : '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                    transition: 'all 0.2s ease',
                    boxShadow: selected ? '0 6px 18px rgba(169, 87, 104, 0.14)' : 'none'
                  }}
                >
                  <div style={{ position: 'relative', width: '100%', height: '100px', borderRadius: '10px', overflow: 'hidden', backgroundColor: '#F6ECE9' }}>
                    <img
                      src={c.image || '/images/hero-cake.png'}
                      alt={c.name}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/images/hero-cake.png';
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    {selected && (
                      <div style={{ position: 'absolute', top: '8px', right: '8px', backgroundColor: 'var(--color-berry)', color: '#FFF', borderRadius: '999px', padding: '0.2rem 0.5rem', fontSize: '0.7rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <CheckCircle2 size={12} /> Selected
                      </div>
                    )}
                    <div
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        display: 'flex',
                        gap: '0.35rem'
                      }}
                    >
                      <button
                        type="button"
                        title="Edit category"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEditCategory(c);
                        }}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '8px',
                          border: '1px solid rgba(92, 26, 41, 0.15)',
                          backgroundColor: 'rgba(255, 255, 255, 0.94)',
                          color: 'var(--color-plum)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.08)'
                        }}
                      >
                        <Edit size={13} />
                      </button>
                      <button
                        type="button"
                        title="Delete category"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingCategoryDelete(c);
                        }}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '8px',
                          border: '1px solid rgba(211, 47, 47, 0.2)',
                          backgroundColor: 'rgba(255, 255, 255, 0.94)',
                          color: '#D32F2F',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.08)'
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--color-plum)' }}>
                    {c.name}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {c.description || 'Masterclass discipline'}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => scrollToSection('overview', 'section-overview')}
              className="btn btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <span>Proceed to Overview &amp; Pricing</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
        
        {/* =========================================================================
            SECTION 2: OVERVIEW & PRICING
            ========================================================================= */}
        <div id="section-overview" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '2rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.4rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <BookOpen size={20} color="var(--color-berry)" />
                <h3 style={{ fontSize: '1.25rem', color: 'var(--color-plum)', margin: 0, fontWeight: 600 }}>
                  2. Overview &amp; Pricing
                </h3>
              </div>
              <span style={{ fontSize: '0.82rem', fontWeight: 600, padding: '0.3rem 0.8rem', borderRadius: '999px', backgroundColor: 'var(--color-blush)', color: 'var(--color-berry)' }}>
                Category: {categories.find(c => c.id === categoryId)?.name || 'Selected'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.2rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.4rem' }}>
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. Modern Floral Palette Masterclass"
                  className="input-field"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.4rem' }}>
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.4rem' }}>
                  Skill Level
                </label>
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                  className="input-field"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="All Levels">All Levels</option>
                </select>
              </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.4rem' }}>
                    Course Fee (INR) * <span style={{ color: 'var(--color-berry)', fontWeight: 400 }}>(Default ₹499)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="input-field"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.4rem' }}>
                    Original Price (INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
              </div>

              <div style={{ marginTop: '1.2rem' }}>
                <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.4rem' }}>
                  Short Teaser Description
                </label>
                <input
                  type="text"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="One-line summary for course cards and search previews"
                  className="input-field"
                />
              </div>

              <div style={{ marginTop: '1.2rem' }}>
                <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.4rem' }}>
                  Thumbnail Image URL
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <input
                    type="text"
                    value={thumbnail}
                    onChange={(e) => setThumbnail(e.target.value)}
                    className="input-field"
                    style={{ flex: 1 }}
                  />
                  <input
                    ref={courseThumbInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadThumbnailImage(file, 'course');
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingCourseThumb}
                    onClick={() => courseThumbInputRef.current?.click()}
                    title="Upload course thumbnail from device"
                    className="btn btn-secondary"
                    style={{
                      padding: '0.65rem 0.85rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem',
                      flexShrink: 0,
                      opacity: uploadingCourseThumb ? 0.6 : 1
                    }}
                  >
                    <ImagePlus size={18} color="var(--color-berry)" />
                    <span style={{ fontSize: '0.84rem' }}>{uploadingCourseThumb ? 'Uploading...' : 'Upload'}</span>
                  </button>
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={status === 'published'}
                    onChange={(e) => setStatus(e.target.checked ? 'published' : 'draft')}
                    style={{ accentColor: 'var(--color-berry)', width: '16px', height: '16px' }}
                  />
                  <span style={{ fontWeight: 600, color: 'var(--color-plum)' }}>Published on Website</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    ({status === 'published' ? 'Visible in academy curriculum' : 'Hidden as draft'})
                  </span>
                </label>
              </div>
            </div>
        </div>

        {/* =========================================================================
            SECTION 2: ABOUT & OUTCOMES (DEDICATED USER-FRIENDLY MANAGER)
            ========================================================================= */}
        <div id="section-about" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Quick Context Tip */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem 1.25rem', backgroundColor: '#FFF5F6', borderRadius: '12px', border: '1px solid rgba(220, 165, 175, 0.4)', color: 'var(--color-plum)' }}>
              <Info size={18} color="var(--color-berry)" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>
                <strong>Live Course Sync:</strong> Everything configured in this tab directly customizes the <strong>About</strong> and <strong>Outcomes</strong> tabs on the public course page (<code>/courses/{slug || '...'}</code>).
              </div>
            </div>

            {/* -------------------------------------------------------------
                SECTION 1: LEARNING OUTCOMES ("What You'll Master in This Course")
                ------------------------------------------------------------- */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '2rem', border: '1.5px solid rgba(163, 61, 89, 0.15)', boxShadow: '0 4px 20px rgba(87, 51, 58, 0.04)' }}>
              
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <Award size={20} color="var(--color-berry)" />
                    <h3 style={{ fontSize: '1.3rem', color: 'var(--color-plum)', margin: 0, fontWeight: 700 }}>
                      What You'll Master (Learning Outcomes)
                    </h3>
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
                    Add key culinary competencies, formulation formulas, and decorating techniques students achieve.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-berry)', backgroundColor: '#FFF0F3', padding: '0.35rem 0.8rem', borderRadius: '999px' }}>
                    {learningOutcomes.length} Outcomes Listed
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAddOutcome()}
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <Plus size={15} /> Add Outcome
                  </button>
                </div>
              </div>

              {/* Dynamic Outcomes List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {learningOutcomes.map((outcome, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.75rem 1rem',
                      backgroundColor: 'var(--color-cream)',
                      borderRadius: '12px',
                      border: '1px solid rgba(220, 165, 175, 0.35)',
                      transition: 'border-color 0.2s ease'
                    }}
                  >
                    {/* Number Badge */}
                    <span
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--color-berry)',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        flexShrink: 0
                      }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    {/* Outcome Text Input */}
                    <input
                      type="text"
                      value={outcome}
                      onChange={(e) => handleOutcomeChange(idx, e.target.value)}
                      placeholder={`Outcome #${idx + 1} (e.g. Master the Swiss meringue buttercream formula for all weather climates)`}
                      className="input-field"
                      style={{
                        flex: 1,
                        backgroundColor: '#FFFFFF',
                        border: '1px solid rgba(87, 51, 58, 0.15)',
                        padding: '0.65rem 0.9rem',
                        fontSize: '0.92rem'
                      }}
                    />

                    {/* Reorder Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      <button
                        type="button"
                        onClick={() => handleMoveOutcome(idx, 'up')}
                        disabled={idx === 0}
                        title="Move Up"
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: idx === 0 ? 'not-allowed' : 'pointer',
                          color: idx === 0 ? 'var(--text-light)' : 'var(--color-plum)',
                          padding: '0.3rem',
                          borderRadius: '4px'
                        }}
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveOutcome(idx, 'down')}
                        disabled={idx === learningOutcomes.length - 1}
                        title="Move Down"
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: idx === learningOutcomes.length - 1 ? 'not-allowed' : 'pointer',
                          color: idx === learningOutcomes.length - 1 ? 'var(--text-light)' : 'var(--color-plum)',
                          padding: '0.3rem',
                          borderRadius: '4px'
                        }}
                      >
                        <ChevronDown size={16} />
                      </button>
                    </div>

                    {/* Remove Button */}
                    <button
                      type="button"
                      onClick={() => handleRemoveOutcome(idx)}
                      title="Remove Outcome"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#D32F2F',
                        cursor: 'pointer',
                        padding: '0.4rem',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add Outcome & Quick Inspiration Chips */}
              <div style={{ marginTop: '1.25rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem' }}>
                <button
                  type="button"
                  onClick={() => handleAddOutcome()}
                  className="btn btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem' }}
                >
                  <Plus size={16} /> Add Another Outcome
                </button>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <span>Quick Starter Chips:</span>
                  {[
                    'Razor-sharp 90° edges & disc smoothing',
                    'Swiss meringue buttercream climate formula',
                    'Multi-tiered cake structural doweling',
                    'Chocolate tempering & mirror shine ratios'
                  ].map((preset, pIdx) => (
                    <button
                      key={pIdx}
                      type="button"
                      onClick={() => handleAddOutcome(preset)}
                      style={{
                        backgroundColor: '#FFF0F3',
                        border: '1px solid rgba(163, 61, 89, 0.25)',
                        color: 'var(--color-berry)',
                        borderRadius: '999px',
                        padding: '0.2rem 0.65rem',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'var(--color-berry)';
                        e.currentTarget.style.color = '#FFF';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#FFF0F3';
                        e.currentTarget.style.color = 'var(--color-berry)';
                      }}
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* -------------------------------------------------------------
                SECTION: COURSE ASSETS & DOWNLOADABLE DOCUMENTS
                ------------------------------------------------------------- */}
            <div
              id="section-assets"
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 'var(--radius-lg)',
                padding: '2rem',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Paperclip size={20} color="var(--color-berry)" />
                  <div>
                    <h3 style={{ fontSize: '1.3rem', color: 'var(--color-plum)', margin: 0, fontWeight: 700 }}>
                      Downloadable Recipes &amp; Course Assets
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
                      Upload printable recipe cards, ratio worksheets, templates, or PDF guides synced to the student classroom.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
                  <span style={{ fontSize: '0.82rem', backgroundColor: 'var(--color-cream)', color: 'var(--color-berry)', padding: '0.35rem 0.75rem', borderRadius: '999px', fontWeight: 600 }}>
                    {resources.length} {resources.length === 1 ? 'Asset' : 'Assets'} Attached
                  </span>
                  <input
                    ref={assetFileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.webp,.zip"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleUploadAssetFile(file);
                      }
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingAsset}
                    onClick={() => assetFileInputRef.current?.click()}
                    className="btn btn-primary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', opacity: uploadingAsset ? 0.7 : 1 }}
                  >
                    <Upload size={15} /> {uploadingAsset ? 'Uploading...' : 'Upload Document'}
                  </button>
                  <button
                    type="button"
                    onClick={handleAddExternalAsset}
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
                  >
                    <Plus size={15} /> Add Link
                  </button>
                </div>
              </div>

              {assetUploadError && (
                <div style={{ backgroundColor: '#FFF5F5', border: '1px solid #FEB2B2', color: '#C53030', padding: '0.7rem 1rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem' }}>
                  {assetUploadError}
                </div>
              )}

              {resources.length === 0 ? (
                <div
                  style={{
                    border: '1.5px dashed rgba(163, 61, 89, 0.3)',
                    borderRadius: '12px',
                    padding: '1.75rem',
                    textAlign: 'center',
                    backgroundColor: 'var(--color-cream)'
                  }}
                >
                  <Paperclip size={26} color="var(--color-berry)" style={{ marginBottom: '0.5rem', opacity: 0.8 }} />
                  <div style={{ fontWeight: 600, color: 'var(--color-plum)', fontSize: '0.95rem', marginBottom: '0.25rem' }}>
                    No downloadable assets attached yet
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', margin: '0 0 1rem 0' }}>
                    Upload PDFs, Word recipe cards, Excel cost/ratio sheets, or images (max 15 MB per file).
                  </p>
                  <button
                    type="button"
                    disabled={uploadingAsset}
                    onClick={() => assetFileInputRef.current?.click()}
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    <Upload size={14} /> Choose File from Computer
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {resources.map((asset, aIdx) => (
                    <div
                      key={asset.id || aIdx}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '0.65rem',
                        backgroundColor: 'var(--color-cream)',
                        padding: '0.75rem 1rem',
                        borderRadius: '10px',
                        border: '1px solid rgba(220, 165, 175, 0.35)'
                      }}
                    >
                      <span
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          backgroundColor: 'var(--color-berry)',
                          color: '#FFFFFF',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {String(aIdx + 1).padStart(2, '0')}
                      </span>

                      <input
                        type="text"
                        value={asset.title}
                        onChange={(e) => handleAssetChange(aIdx, { title: e.target.value })}
                        placeholder="Asset title (e.g. Master Recipe Card)"
                        className="input-field"
                        style={{ flex: '1 1 200px', minWidth: '160px', backgroundColor: '#FFFFFF', padding: '0.5rem 0.7rem', fontSize: '0.88rem' }}
                      />

                      <select
                        value={asset.type}
                        onChange={(e) => handleAssetChange(aIdx, { type: e.target.value as ResourceAttachment['type'] })}
                        className="input-field"
                        style={{ width: '120px', flex: '0 0 auto', backgroundColor: '#FFFFFF', padding: '0.5rem 0.55rem', fontSize: '0.84rem' }}
                      >
                        <option value="pdf">PDF</option>
                        <option value="recipe">Recipe</option>
                        <option value="template">Worksheet</option>
                        <option value="doc">Document</option>
                      </select>

                      <input
                        type="text"
                        value={asset.size}
                        onChange={(e) => handleAssetChange(aIdx, { size: e.target.value })}
                        placeholder="Size (e.g. 1.2 MB)"
                        className="input-field"
                        style={{ width: '105px', flex: '0 0 auto', backgroundColor: '#FFFFFF', padding: '0.5rem 0.6rem', fontSize: '0.82rem' }}
                      />

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flex: '1 1 200px', minWidth: '160px' }}>
                        <input
                          type="text"
                          value={asset.url}
                          onChange={(e) => handleAssetChange(aIdx, { url: e.target.value })}
                          placeholder="Uploaded URL or https://..."
                          className="input-field"
                          style={{ flex: 1, backgroundColor: '#FFFFFF', padding: '0.5rem 0.65rem', fontSize: '0.82rem' }}
                        />
                        {asset.url && asset.url !== '#' && (
                          <a
                            href={asset.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Preview / Download file"
                            style={{ color: 'var(--color-berry)', display: 'inline-flex', padding: '0.3rem' }}
                          >
                            <ExternalLink size={15} />
                          </a>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                        <button
                          type="button"
                          onClick={() => handleMoveAsset(aIdx, 'up')}
                          disabled={aIdx === 0}
                          style={{ background: 'none', border: 'none', cursor: aIdx === 0 ? 'default' : 'pointer', color: aIdx === 0 ? '#ccc' : 'var(--color-plum)', padding: '0.25rem' }}
                        >
                          <ChevronUp size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveAsset(aIdx, 'down')}
                          disabled={aIdx === resources.length - 1}
                          style={{ background: 'none', border: 'none', cursor: aIdx === resources.length - 1 ? 'default' : 'pointer', color: aIdx === resources.length - 1 ? '#ccc' : 'var(--color-plum)', padding: '0.25rem' }}
                        >
                          <ChevronDown size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveAsset(aIdx)}
                          title="Remove asset"
                          style={{ background: 'none', border: 'none', color: '#D32F2F', cursor: 'pointer', padding: '0.3rem' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* -------------------------------------------------------------
                SECTION 2: ABOUT THIS MASTERCLASS DETAILS & REQUIREMENTS
                ------------------------------------------------------------- */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '2rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-subtle)' }}>
                <FileText size={20} color="var(--color-berry)" />
                <div>
                  <h3 style={{ fontSize: '1.3rem', color: 'var(--color-plum)', margin: 0, fontWeight: 700 }}>
                    About This Masterclass (Narrative &amp; Requirements)
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
                    This comprehensive text is featured under the "About this Masterclass" tab on the course detail page.
                  </p>
                </div>
              </div>

              {/* Masterclass In-depth Description */}
              <div style={{ marginBottom: '2rem' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.5rem' }}>
                  Full Masterclass Overview &amp; Syllabus Story *
                </label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed multi-paragraph breakdown of what makes this course unique, technique methodologies, and workshop structure..."
                  className="input-field"
                  style={{ lineHeight: 1.6, fontSize: '0.95rem' }}
                />
                <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', marginTop: '0.35rem' }}>
                  Character count: {description.length} • Displays in the primary paragraph block of the About tab.
                </div>
              </div>

              {/* Two-Column Grid: Prerequisites & Equipment Needed */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                
                {/* Column 1: Prerequisites */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <FileText size={17} color="var(--color-berry)" />
                      <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--color-plum)', margin: 0 }}>
                        Prerequisites ({prerequisites.length})
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddPrereq()}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem' }}
                    >
                      <Plus size={13} /> Add Item
                    </button>
                  </div>

                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                    Prerequisite skills or knowledge students should know before enrolling.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {prerequisites.map((prereq, pIdx) => (
                      <div
                        key={pIdx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          backgroundColor: 'var(--color-cream)',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '8px',
                          border: '1px solid rgba(220, 165, 175, 0.3)'
                        }}
                      >
                        <span style={{ color: 'var(--color-berry)', fontWeight: 700, fontSize: '1.1rem', lineHeight: 1 }}>•</span>
                        <input
                          type="text"
                          value={prereq}
                          onChange={(e) => handlePrereqChange(pIdx, e.target.value)}
                          placeholder="e.g. Basic enthusiasm for baking"
                          className="input-field"
                          style={{ flex: 1, backgroundColor: '#FFF', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                        />
                        <button
                          type="button"
                          onClick={() => handleMovePrereq(pIdx, 'up')}
                          disabled={pIdx === 0}
                          style={{ background: 'none', border: 'none', cursor: pIdx === 0 ? 'default' : 'pointer', color: pIdx === 0 ? '#ccc' : 'var(--color-plum)' }}
                        >
                          <ChevronUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMovePrereq(pIdx, 'down')}
                          disabled={pIdx === prerequisites.length - 1}
                          style={{ background: 'none', border: 'none', cursor: pIdx === prerequisites.length - 1 ? 'default' : 'pointer', color: pIdx === prerequisites.length - 1 ? '#ccc' : 'var(--color-plum)' }}
                        >
                          <ChevronDown size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePrereq(pIdx)}
                          style={{ background: 'none', border: 'none', color: '#D32F2F', cursor: 'pointer', padding: '0.2rem' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Column 2: Required Equipment */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <ChefHat size={17} color="var(--color-berry)" />
                      <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--color-plum)', margin: 0 }}>
                        Required Equipment &amp; Tools ({equipmentNeeded.length})
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddEquipment()}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem' }}
                    >
                      <Plus size={13} /> Add Tool
                    </button>
                  </div>

                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                    Baking tools, pans, turntables, or electric appliances needed.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {equipmentNeeded.map((eq, eIdx) => (
                      <div
                        key={eIdx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          backgroundColor: 'var(--color-cream)',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '8px',
                          border: '1px solid rgba(220, 165, 175, 0.3)'
                        }}
                      >
                        <ChefHat size={14} color="var(--color-berry)" style={{ flexShrink: 0 }} />
                        <input
                          type="text"
                          value={eq}
                          onChange={(e) => handleEquipmentChange(eIdx, e.target.value)}
                          placeholder="e.g. Revolving cake turntable"
                          className="input-field"
                          style={{ flex: 1, backgroundColor: '#FFF', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                        />
                        <button
                          type="button"
                          onClick={() => handleMoveEquipment(eIdx, 'up')}
                          disabled={eIdx === 0}
                          style={{ background: 'none', border: 'none', cursor: eIdx === 0 ? 'default' : 'pointer', color: eIdx === 0 ? '#ccc' : 'var(--color-plum)' }}
                        >
                          <ChevronUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveEquipment(eIdx, 'down')}
                          disabled={eIdx === equipmentNeeded.length - 1}
                          style={{ background: 'none', border: 'none', cursor: eIdx === equipmentNeeded.length - 1 ? 'default' : 'pointer', color: eIdx === equipmentNeeded.length - 1 ? '#ccc' : 'var(--color-plum)' }}
                        >
                          <ChevronDown size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveEquipment(eIdx)}
                          style={{ background: 'none', border: 'none', color: '#D32F2F', cursor: 'pointer', padding: '0.2rem' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
        </div>

        {/* =========================================================================
            SECTION 3: STRUCTURED CURRICULUM BUILDER
            ========================================================================= */}
        <div id="section-curriculum" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: '2rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <Layers size={20} color="var(--color-berry)" />
                    <h3 style={{ fontSize: '1.25rem', color: 'var(--color-plum)', margin: 0, fontWeight: 700 }}>
                      Structured Curriculum Builder
                    </h3>
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
                    Organize learning modules and assign video lectures with preview permissions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddModule}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <Plus size={16} /> Add Module
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {modules.map((mod, mIdx) => (
                  <div
                    key={mod.id}
                    style={{
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.5rem',
                      backgroundColor: 'var(--color-cream)'
                    }}
                  >
                    {/* Module Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <div style={{ fontWeight: 600, color: 'var(--color-plum)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Layers size={18} color="var(--color-berry)" />
                        <span>Module {mIdx + 1}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <button
                          type="button"
                          onClick={() => handleMoveModule(mIdx, 'up')}
                          disabled={mIdx === 0}
                          title="Move module up"
                          style={{ background: 'none', border: 'none', cursor: mIdx === 0 ? 'default' : 'pointer', color: mIdx === 0 ? '#ccc' : 'var(--color-plum)', padding: '0.25rem' }}
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveModule(mIdx, 'down')}
                          disabled={mIdx === modules.length - 1}
                          title="Move module down"
                          style={{ background: 'none', border: 'none', cursor: mIdx === modules.length - 1 ? 'default' : 'pointer', color: mIdx === modules.length - 1 ? '#ccc' : 'var(--color-plum)', padding: '0.25rem' }}
                        >
                          <ChevronDown size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveModule(mod.id)}
                          style={{ background: 'none', border: 'none', color: '#D32F2F', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}
                        >
                          <Trash2 size={14} /> Remove Module
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                      <input
                        type="text"
                        value={mod.title}
                        onChange={(e) => {
                          const updated = [...modules];
                          updated[mIdx].title = e.target.value;
                          setModules(updated);
                        }}
                        placeholder="Module Title"
                        className="input-field"
                        style={{ backgroundColor: '#FFFFFF' }}
                      />
                      <input
                        type="text"
                        value={mod.description}
                        onChange={(e) => {
                          const updated = [...modules];
                          updated[mIdx].description = e.target.value;
                          setModules(updated);
                        }}
                        placeholder="Module Short Summary"
                        className="input-field"
                        style={{ backgroundColor: '#FFFFFF' }}
                      />
                    </div>

                    {/* Lessons in Module */}
                    <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-sm)', padding: '1rem', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-plum)', textTransform: 'uppercase' }}>
                          Lessons in Module ({mod.lessons?.length || 0})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddLesson(mod.id)}
                          style={{ background: 'none', border: 'none', color: 'var(--color-berry)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                        >
                          <Plus size={14} /> Add Lesson
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                        {mod.lessons?.map((les, lIdx) => (
                          <div
                            key={les.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem',
                              padding: '0.5rem',
                              borderRadius: '4px',
                              backgroundColor: 'var(--color-cream)',
                              fontSize: '0.85rem'
                            }}
                          >
                            <Play size={14} color="var(--color-berry)" />
                            <input
                              type="text"
                              value={les.title}
                              onChange={(e) => {
                                const updated = [...modules];
                                updated[mIdx].lessons[lIdx].title = e.target.value;
                                setModules(updated);
                              }}
                              className="input-field"
                              style={{ flex: 1, padding: '0.35rem 0.6rem', fontSize: '0.85rem', backgroundColor: '#FFF' }}
                            />
                            <input
                              type="text"
                              value={les.duration}
                              onChange={(e) => {
                                const val = e.target.value;
                                const parsedSec = parseDurationToSeconds(val);
                                const updated = modules.map((m, mi) =>
                                  mi === mIdx
                                    ? {
                                        ...m,
                                        lessons: m.lessons.map((l, li) =>
                                          li === lIdx
                                            ? {
                                                ...l,
                                                duration: val,
                                                durationSeconds: parsedSec > 0 ? parsedSec : l.durationSeconds
                                              }
                                            : l
                                        )
                                      }
                                    : m
                                );
                                setModules(updated);
                                const totalStr = computeTotalCourseDuration(updated);
                                if (totalStr !== '0m') setTotalDuration(totalStr);
                              }}
                              placeholder="15:00"
                              className="input-field"
                              style={{ width: '80px', padding: '0.35rem 0.6rem', fontSize: '0.85rem', backgroundColor: '#FFF' }}
                            />
                            <LessonVideoUploadButton
                              lessonId={les.id}
                              lessonTitle={les.title || `Lesson ${lIdx + 1}`}
                              courseTitle={title}
                              currentVideoReference={les.videoReference}
                              currentDuration={les.duration}
                              driveFileId={(les as any).driveFileId}
                              videoProvider={(les as any).videoProvider}
                              youtubeVideoId={(les as any).youtubeVideoId}
                              youtubeProcessingStatus={(les as any).youtubeProcessingStatus}
                              videoStatus={(les as any).videoStatus}
                              videoFilename={(les as any).videoFilename}
                              videoSize={(les as any).videoSize}
                              courseId={id || 'new'}
                              moduleId={mod.id}
                              onDurationDetected={(formattedDuration, durationSeconds) => {
                                setModules((prev) => {
                                  const next = prev.map((m, mi) =>
                                    mi === mIdx
                                      ? {
                                          ...m,
                                          lessons: m.lessons.map((l, li) =>
                                            li === lIdx
                                              ? { ...l, duration: formattedDuration, durationSeconds }
                                              : l
                                          )
                                        }
                                      : m
                                  );
                                  const totalStr = computeTotalCourseDuration(next);
                                  if (totalStr !== '0m') setTotalDuration(totalStr);
                                  return next;
                                });
                              }}
                              onVideoUploaded={(streamUrl, driveFileId, filename, size, durationFormatted, durationSeconds, youtubeMeta) => {
                                setModules((prev) => {
                                  const prevLesson = prev[mIdx]?.lessons?.[lIdx];
                                  const prevDriveId = (prevLesson as any)?.driveFileId;
                                  if (prevDriveId && prevDriveId !== driveFileId) {
                                    replacedDriveIdsRef.current.push(prevDriveId);
                                  }
                                  const next = prev.map((m, mi) =>
                                    mi === mIdx
                                      ? {
                                          ...m,
                                          lessons: m.lessons.map((l, li) =>
                                            li === lIdx
                                              ? {
                                                  ...l,
                                                  videoReference: streamUrl,
                                                  ...(durationFormatted
                                                    ? { duration: durationFormatted, durationSeconds }
                                                    : {}),
                                                  driveFileId: driveFileId || undefined,
                                                  videoFilename: filename,
                                                  videoSize: size,
                                                  ...(youtubeMeta
                                                    ? {
                                                        videoProvider: youtubeMeta.videoProvider,
                                                        youtubeVideoId: youtubeMeta.youtubeVideoId,
                                                        youtubePrivacyStatus: youtubeMeta.youtubePrivacyStatus,
                                                        youtubeProcessingStatus: youtubeMeta.youtubeProcessingStatus,
                                                        videoStatus: youtubeMeta.videoStatus
                                                      }
                                                    : {
                                                        videoProvider: 'google_drive',
                                                        youtubeVideoId: undefined,
                                                        youtubePrivacyStatus: undefined,
                                                        youtubeProcessingStatus: undefined,
                                                        videoStatus: 'ready'
                                                      })
                                                }
                                              : l
                                          )
                                        }
                                      : m
                                  );
                                  const totalStr = computeTotalCourseDuration(next);
                                  if (totalStr !== '0m') setTotalDuration(totalStr);
                                  return next;
                                });
                              }}
                              onVideoRemoved={() => {
                                setModules((prev) => {
                                  const prevDriveId = (prev[mIdx]?.lessons?.[lIdx] as any)?.driveFileId;
                                  if (prevDriveId) {
                                    replacedDriveIdsRef.current.push(prevDriveId);
                                  }
                                  return prev.map((m, mi) =>
                                    mi === mIdx
                                      ? {
                                          ...m,
                                          lessons: m.lessons.map((l, li) =>
                                            li === lIdx
                                              ? {
                                                  ...l,
                                                  videoReference: '',
                                                  driveFileId: undefined,
                                                  videoFilename: undefined,
                                                  videoSize: undefined,
                                                  videoProvider: undefined,
                                                  youtubeVideoId: undefined,
                                                  youtubePrivacyStatus: undefined,
                                                  youtubeProcessingStatus: undefined,
                                                  videoStatus: undefined
                                                }
                                              : l
                                          )
                                        }
                                      : m
                                  );
                                });
                              }}
                            />
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.15rem', flexShrink: 0 }}>
                              <button
                                type="button"
                                onClick={() => handleMoveLesson(mIdx, lIdx, 'up')}
                                disabled={lIdx === 0}
                                title="Move lesson up"
                                style={{ background: 'none', border: 'none', cursor: lIdx === 0 ? 'default' : 'pointer', color: lIdx === 0 ? '#ccc' : 'var(--color-plum)', padding: '0.2rem' }}
                              >
                                <ChevronUp size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveLesson(mIdx, lIdx, 'down')}
                                disabled={lIdx === (mod.lessons?.length || 1) - 1}
                                title="Move lesson down"
                                style={{ background: 'none', border: 'none', cursor: lIdx === (mod.lessons?.length || 1) - 1 ? 'default' : 'pointer', color: lIdx === (mod.lessons?.length || 1) - 1 ? '#ccc' : 'var(--color-plum)', padding: '0.2rem' }}
                              >
                                <ChevronDown size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveLesson(mod.id, les.id)}
                                style={{ background: 'none', border: 'none', color: '#D32F2F', cursor: 'pointer', padding: '0.2rem', flexShrink: 0 }}
                                title="Delete lesson"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                ))}
              </div>

            </div>

            {/* Final Save Action */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
              <button
                type="submit"
                disabled={isSaving}
                className="btn btn-primary btn-lg"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Save size={18} /> {isSaving ? 'Saving Masterclass...' : 'Save Masterclass & Publish Updates'}
              </button>
            </div>
        </div>

      </form>

      <ConfirmActionModal
        open={Boolean(pendingCategoryDelete)}
        title="Delete Course Category?"
        itemLabel={pendingCategoryDelete ? `"${pendingCategoryDelete.name}"` : undefined}
        description={
          pendingCategoryDelete && (pendingCategoryDelete.courseCount || 0) > 0
            ? `This category has ${pendingCategoryDelete.courseCount} course(s) linked to it. Deleting it will permanently remove this category and its linked courses from Neon PostgreSQL.`
            : 'This will permanently delete this course category from Neon PostgreSQL.'
        }
        confirmLabel={deletingCategory ? 'Deleting...' : 'Delete Category'}
        onCancel={() => setPendingCategoryDelete(null)}
        onConfirm={handleConfirmDeleteCategory}
      />

      <ConfirmActionModal
        open={Boolean(pendingRemoval)}
        title={pendingRemoval?.type === 'module' ? 'Remove Course Module?' : 'Remove Course Lesson?'}
        itemLabel={pendingRemoval ? `"${pendingRemoval.label}"` : undefined}
        description={
          pendingRemoval?.type === 'module'
            ? 'This will remove the module and all lessons inside it from this course curriculum.'
            : 'This will remove the lesson from this module.'
        }
        confirmLabel={pendingRemoval?.type === 'module' ? 'Remove Module' : 'Remove Lesson'}
        onCancel={() => setPendingRemoval(null)}
        onConfirm={confirmCurriculumRemoval}
      />

    </div>
  );
};
