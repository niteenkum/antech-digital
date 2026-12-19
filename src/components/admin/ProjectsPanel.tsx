"use client";

import { useState, FormEvent, ChangeEvent } from "react";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Upload,
  X,
  Star,
  DownloadCloud,
  Loader2,
  MapPin,
} from "lucide-react";
import { db, storage } from "@/lib/firebase";
import { PROJECTS, type ProjectCategory } from "@/data/antech";
import type { FirestoreProject } from "@/types/admin";

interface FormState {
  title: string;
  domain: string;
  liveUrl: string;
  category: ProjectCategory;
  categoryLabel: string;
  city: string;
  region: string;
  industry: string;
  summary: string;
  techStack: string;
  imageSrc: string;
  featured: boolean;
}

const EMPTY_FORM: FormState = {
  title: "",
  domain: "",
  liveUrl: "https://",
  category: "saas",
  categoryLabel: "Web App",
  city: "Nagpur",
  region: "Maharashtra",
  industry: "",
  summary: "",
  techStack: "Next.js, TypeScript, Tailwind",
  imageSrc: "",
  featured: false,
};

export function ProjectsPanel({ projects }: { projects: FirestoreProject[] }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");

  function openAddModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setModalOpen(true);
  }

  function openEditModal(project: FirestoreProject) {
    setEditingId(project.id);
    setForm({
      title: project.title,
      domain: project.domain,
      liveUrl: project.liveUrl,
      category: project.category,
      categoryLabel: project.categoryLabel,
      city: project.city,
      region: project.region,
      industry: project.industry,
      summary: project.summary,
      techStack: project.techStack.join(", "),
      imageSrc: project.imageSrc,
      featured: project.featured,
    });
    setError("");
    setModalOpen(true);
  }

  async function handleSeedDefaults() {
    if (!db) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      PROJECTS.forEach((p, idx) => {
        const docRef = doc(collection(db!, "projects"), p.id);
        batch.set(docRef, {
          title: p.title,
          domain: p.domain,
          liveUrl: p.liveUrl,
          category: p.category,
          categoryLabel: p.categoryLabel,
          city: p.city,
          region: p.region,
          industry: p.industry,
          summary: p.summary,
          techStack: p.techStack,
          imageSrc: p.imageSrc,
          featured: Boolean(p.featured),
          order: idx,
        });
      });
      await batch.commit();
    } finally {
      setSeeding(false);
    }
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !storage) return;
    setUploading(true);
    setError("");
    try {
      const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const storageRef = ref(storage, `projects/${safeName}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setForm((prev) => ({ ...prev, imageSrc: url }));
    } catch {
      setError(
        "Image upload failed. Make sure Firebase Storage is enabled, or paste a direct image URL / path."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    setSaving(true);
    setError("");

    const payload = {
      title: form.title.trim(),
      domain: form.domain.trim(),
      liveUrl: form.liveUrl.trim(),
      category: form.category,
      categoryLabel: form.categoryLabel.trim() || "Web Platform",
      city: form.city.trim() || "Remote",
      region: form.region.trim() || "India",
      industry: form.industry.trim() || "Technology",
      summary: form.summary.trim(),
      techStack: form.techStack
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      imageSrc: form.imageSrc.trim(),
      featured: form.featured,
      order: editingId
        ? projects.find((p) => p.id === editingId)?.order ?? projects.length
        : projects.length,
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, "projects", editingId), payload);
      } else {
        await addDoc(collection(db, "projects"), payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save project to Firestore."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleFeatured(project: FirestoreProject) {
    if (!db) return;
    await updateDoc(doc(db, "projects", project.id), {
      featured: !project.featured,
    });
  }

  async function handleDelete(id: string) {
    if (!db) return;
    if (!window.confirm("Remove this project from Firestore?")) return;
    await deleteDoc(doc(db, "projects", id));
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#1d1d1f]">
            Portfolio Projects ({projects.length})
          </h2>
          <p className="text-xs text-[#6e6e73]">
            Changes saved here automatically sync to your live landing page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {projects.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDefaults}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e8ed] bg-white hover:bg-[#f5f5f7] px-4 py-2 text-xs font-semibold text-[#1d1d1f] cursor-pointer disabled:opacity-60"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <DownloadCloud className="w-3.5 h-3.5 text-[#0071e3]" />
              )}
              Import Default 8 Projects
            </button>
          )}

          <button
            type="button"
            onClick={openAddModal}
            className="btn-iris inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Project
          </button>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#e8e8ed] p-12 text-center">
          <p className="text-sm font-semibold text-[#1d1d1f]">
            No projects in Firestore yet
          </p>
          <p className="mt-1 text-xs text-[#6e6e73] max-w-md mx-auto">
            Click &ldquo;Import Default 8 Projects&rdquo; to load all your existing
            Antech Digital projects into Firebase, or add a brand-new project.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((project) => (
            <div
              key={project.id}
              className="rounded-3xl bg-white border border-[#e8e8ed] p-4 flex flex-col justify-between shadow-2xs"
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#f5f5f7] border border-[#e8e8ed]">
                  {project.imageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.imageSrc}
                      alt={project.title}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-xs text-[#86868b]">
                      No screenshot
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#f5f5f7] border border-[#e8e8ed] px-2.5 py-0.5 text-[10px] font-semibold text-[#1d1d1f]">
                    {project.categoryLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#6e6e73]">
                    <MapPin className="w-3 h-3 text-[#0071e3]" />
                    {project.city}
                  </span>
                </div>

                <h3 className="mt-2 text-sm font-bold text-[#1d1d1f]">
                  {project.title}
                </h3>
                <p className="text-xs text-[#6e6e73] mt-1 line-clamp-2">
                  {project.summary}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#f0f0f2] flex items-center justify-between gap-2">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0071e3] hover:underline truncate"
                >
                  {project.domain}
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleFeatured(project)}
                    title={project.featured ? "Featured" : "Mark as featured"}
                    className={`rounded-full p-1.5 border cursor-pointer transition-colors ${
                      project.featured
                        ? "bg-[#1d1d1f] border-[#1d1d1f] text-amber-300"
                        : "bg-white border-[#e8e8ed] text-[#86868b] hover:text-[#1d1d1f]"
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(project)}
                    aria-label={`Edit ${project.title}`}
                    className="rounded-full p-1.5 border border-[#e8e8ed] text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(project.id)}
                    aria-label={`Delete ${project.title}`}
                    className="rounded-full p-1.5 border border-[#e8e8ed] text-[#6e6e73] hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Project Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs p-4 flex items-center justify-center overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-[28px] bg-white border border-[#e8e8ed] p-6 shadow-2xl my-8"
          >
            <div className="flex items-center justify-between border-b border-[#f0f0f2] pb-3.5">
              <h3 className="text-base font-bold text-[#1d1d1f]">
                {editingId ? "Edit Project" : "Add New Project"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 border border-[#e8e8ed] text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Project Title *
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="TuitionSuite"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Display Domain *
                  </label>
                  <input
                    required
                    value={form.domain}
                    onChange={(e) => setForm({ ...form, domain: e.target.value })}
                    placeholder="tuitionsuite.in"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Live URL *
                  </label>
                  <input
                    required
                    type="url"
                    value={form.liveUrl}
                    onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                    placeholder="https://tuitionsuite.in/"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value as ProjectCategory,
                      })
                    }
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  >
                    <option value="saas">SaaS &amp; Portals</option>
                    <option value="platform">Web Platforms</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Badge Label
                  </label>
                  <input
                    value={form.categoryLabel}
                    onChange={(e) =>
                      setForm({ ...form, categoryLabel: e.target.value })
                    }
                    placeholder="Fleet SaaS & App"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    City
                  </label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Nagpur & Pune"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                    Industry
                  </label>
                  <input
                    value={form.industry}
                    onChange={(e) =>
                      setForm({ ...form, industry: e.target.value })
                    }
                    placeholder="EdTech SaaS"
                    className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                  Summary *
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder="Short description of what was built..."
                  className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                  Tech Stack (comma separated)
                </label>
                <input
                  value={form.techStack}
                  onChange={(e) =>
                    setForm({ ...form, techStack: e.target.value })
                  }
                  placeholder="Next.js, TypeScript, Firebase"
                  className="w-full rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6e6e73] mb-1">
                  Screenshot URL or Upload to Firebase Storage
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.imageSrc}
                    onChange={(e) =>
                      setForm({ ...form, imageSrc: e.target.value })
                    }
                    placeholder="/projects/tuitionsuite.png or https://..."
                    className="flex-1 rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] focus:bg-white focus:border-[#0071e3] focus:outline-none"
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#e8e8ed] bg-white hover:bg-[#f5f5f7] px-3.5 py-2 text-xs font-semibold text-[#1d1d1f] cursor-pointer shrink-0">
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-[#0071e3]" />
                    )}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1d1d1f] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) =>
                    setForm({ ...form, featured: e.target.checked })
                  }
                  className="rounded border-[#e8e8ed] accent-[#0071e3]"
                />
                Highlight as Featured project
              </label>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#f0f0f2]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-[#e8e8ed] bg-white px-4 py-2 text-xs font-semibold text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-iris inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingId ? "Save Changes" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
