export function normalizeCourseModules(course) {
  if (Array.isArray(course?.modules) && course.modules.length > 0) {
    return [...course.modules]
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map((mod, mIdx) => ({
        id: mod._id ? String(mod._id) : `mod-${mIdx}`,
        title: mod.title || `Module ${mIdx + 1}`,
        description: mod.description || "",
        order: mod.order ?? mIdx,
        lessons: (mod.lessons || []).map((lesson, lIdx) => ({
          id: lesson._id ? String(lesson._id) : `mod-${mIdx}-les-${lIdx}`,
          title: lesson.title || `Lesson ${lIdx + 1}`,
          videoUrl: lesson.videoUrl || lesson.video || "",
          description: lesson.description || "",
          duration: lesson.duration || "",
          resources: (lesson.resources || []).map((r) => ({
            title: r.title,
            url: r.url
          }))
        }))
      }));
  }

  const legacyLessons = Array.isArray(course?.lessons) ? course.lessons : [];
  if (!legacyLessons.length) {
    return [];
  }

  return [
    {
      id: "mod-default",
      title: "Course Curriculum",
      description: "",
      order: 0,
      lessons: legacyLessons.map((lesson, idx) => ({
        id: `legacy-${idx}`,
        title: lesson.title || `Lesson ${idx + 1}`,
        videoUrl: lesson.video || "",
        description: "",
        duration: "",
        resources: []
      }))
    }
  ];
}

export function flattenLessons(modules) {
  const list = [];
  for (const mod of modules) {
    for (const lesson of mod.lessons || []) {
      list.push({
        ...lesson,
        moduleId: mod.id,
        moduleTitle: mod.title
      });
    }
  }
  return list;
}

export function countCourseLessons(course) {
  if (Array.isArray(course?.modules) && course.modules.length > 0) {
    return course.modules.reduce(
      (sum, mod) => sum + (Array.isArray(mod.lessons) ? mod.lessons.length : 0),
      0
    );
  }
  return Array.isArray(course?.lessons) ? course.lessons.length : 0;
}
