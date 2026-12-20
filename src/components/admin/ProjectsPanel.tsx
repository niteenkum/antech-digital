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
  Star,
  DownloadCloud,
  Loader2,
  MapPin,
  ChevronDown,
} from "lucide-react";
import { SideDrawer } from "./SideDrawer";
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
          <h2 className="text-base font-bold text-[#14110f]">
            Portfolio Projects ({projects.length})
          </h2>
          <p className="text-xs text-[#6b635b]">
            Changes saved here automatically sync to your live landing page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {projects.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDefaults}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-4 py-2 text-xs font-semibold text-[#14110f] cursor-pointer disabled:opacity-60"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <DownloadCloud className="w-3.5 h-3.5 text-[#ee4412]" />
              )}
              Import Default 8 Projects
            </button>
          )}

          <button
            type="button"
            onClick={openAddModal}
            className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Project
          </button>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#e8e0d4] p-12 text-center">
          <p className="text-sm font-semibold text-[#14110f]">
            No projects in Firestore yet
          </p>
          <p className="mt-1 text-xs text-[#6b635b] max-w-md mx-auto">
            Click &ldquo;Import Default 8 Projects&rdquo; to load all your existing
            Antech Digital projects into Firebase, or add a brand-new project.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((project) => (
            <div
              key={project.id}
              className="rounded-3xl bg-white border border-[#e8e0d4] p-4 flex flex-col justify-between shadow-2xs"
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#f3ede4] border border-[#e8e0d4]">
                  {project.imageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.imageSrc}
                      alt={project.title}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-xs text-[#9a9189]">
                      No screenshot
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#f3ede4] border border-[#e8e0d4] px-2.5 py-0.5 text-[10px] font-semibold text-[#14110f]">
                    {project.categoryLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#6b635b]">
                    <MapPin className="w-3 h-3 text-[#ee4412]" />
                    {project.city}
                  </span>
                </div>

                <h3 className="mt-2 text-sm font-bold text-[#14110f]">
                  {project.title}
                </h3>
                <p className="text-xs text-[#6b635b] mt-1 line-clamp-2">
                  {project.summary}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#efe9df] flex items-center justify-between gap-2">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#ee4412] hover:underline truncate"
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
                        ? "bg-[#14110f] border-[#14110f] text-amber-300"
                        : "bg-white border-[#e8e0d4] text-[#9a9189] hover:text-[#14110f]"
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(project)}
                    aria-label={`Edit ${project.title}`}
                    className="rounded-full p-1.5 border border-[#e8e0d4] text-[#6b635b] hover:text-[#14110f] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(project.id)}
                    aria-label={`Delete ${project.title}`}
                    className="rounded-full p-1.5 border border-[#e8e0d4] text-[#6b635b] hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Project Slide-Over Drawer */}
      <SideDrawer
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Portfolio Project" : "Add Portfolio Project"}
        subtitle="Changes sync directly to your public Antech Digital portfolio."
        widthClass="max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-5 py-2.5 text-xs font-semibold text-[#6b635b] hover:text-[#14110f] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="portfolio-project-form"
              disabled={saving}
              className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingId ? "Save Changes" : "Create Project"}
            </button>
          </div>
        }
      >
        <form
          id="portfolio-project-form"
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Project Title *
              </label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="TuitionSuite"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Display Domain *
              </label>
              <input
                required
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                placeholder="tuitionsuite.in"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Live URL *
              </label>
              <input
                required
                type="url"
                value={form.liveUrl}
                onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                placeholder="https://tuitionsuite.in/"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Category
              </label>
              <div className="relative">
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value as ProjectCategory,
                    })
                  }
                  className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-3.5 pr-9 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors cursor-pointer"
                >
                  <option value="saas">SaaS &amp; Portals</option>
                  <option value="platform">Web Platforms</option>
                </select>
                <ChevronDown
                  className="pointer-events-none w-4 h-4 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Badge Label
              </label>
              <input
                value={form.categoryLabel}
                onChange={(e) =>
                  setForm({ ...form, categoryLabel: e.target.value })
                }
                placeholder="Fleet SaaS & App"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                City
              </label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Nagpur & Pune"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
                Industry
              </label>
              <input
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                placeholder="EdTech SaaS"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Summary *
            </label>
            <textarea
              required
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Short description of what was built..."
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Tech Stack (comma separated)
            </label>
            <input
              value={form.techStack}
              onChange={(e) => setForm({ ...form, techStack: e.target.value })}
              placeholder="Next.js, TypeScript, Firebase"
              className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6b635b] mb-1.5">
              Screenshot URL or Upload to Firebase Storage
            </label>
            <div className="flex gap-2">
              <input
                value={form.imageSrc}
                onChange={(e) => setForm({ ...form, imageSrc: e.target.value })}
                placeholder="/projects/tuitionsuite.png or https://..."
                className="flex-1 rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 transition-colors"
              />
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-3.5 py-2.5 text-xs font-semibold text-[#14110f] transition-colors cursor-pointer shrink-0">
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-[#ee4412]" />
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

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#14110f] cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="rounded border-[#e8e0d4] accent-[#ee4412]"
            />
            Highlight as Featured project
          </label>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
        </form>
      </SideDrawer>
    </div>
  );
}
