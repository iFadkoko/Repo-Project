import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Code2,
  FileText,
  Layers,
} from 'lucide-react';
import {
  getAllProjects,
  getCategoryCounts,
  getProfile,
  getSettings,
} from '@/lib/data';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { Footer } from '@/components/shared/Footer';

export default async function HomePage() {
  const [projects, counts, profile, settings] = await Promise.all([
    getAllProjects(),
    getCategoryCounts(),
    getProfile(),
    getSettings(),
  ]);

  const stlModels = projects
    .filter((p) => p.category === 'cad' && p.cadMeta?.stlUrl)
    .slice(0, 3);
  const cadItems =
    stlModels.length > 0
      ? stlModels
      : projects.filter((p) => p.category === 'cad').slice(0, 3);

  const docItems = projects
    .filter((p) => p.category === 'admin-docs')
    .slice(0, 4);

  const webItems = projects.filter((p) => p.category === 'webdev').slice(0, 2);
  const galleryItems = projects
    .filter((p) => p.category === 'gallery')
    .slice(0, 2);

  return (
    <div className="flex min-h-screen flex-col bg-[#0D1117] text-[#F0F2F5]">
      <WorkspaceNav active="hub" />

      <main className="flex-1">
        {/* Hero Overview — Artboard 01 */}
        <section className="mx-auto max-w-[1200px] px-4 pb-14 pt-16 sm:pt-20 lg:px-6 lg:pb-16 lg:pt-24">
          <div className="max-w-3xl">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B949E]">
              {settings.siteName} / PORTFOLIO · {counts.all} ITEMS ·{' '}
              {profile.name.toUpperCase()}
            </p>

            <h1 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-[#F0F2F5] sm:text-5xl">
              Satu ruang bersih untuk model 3D, dokumen teknik, dan proyek web.
            </h1>

            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#8B949E] sm:text-base">
              Inspeksi langsung model 3D STL hasil SolidCraft di browser, baca
              dokumen operasional Office bergaya Fluent UI, dan jelajahi
              repositori pengembangan web serta galeri render dalam antarmuka
              yang tenang dan terstruktur.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/cad"
                className="inline-flex items-center gap-2 rounded-[6px] bg-[#2F81F7] px-4 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[#388BFD]"
              >
                <span>Buka 3D STL Viewer</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/admin-docs"
                className="inline-flex items-center gap-2 rounded-[6px] border border-[#30363D] bg-[#161B22] px-4 py-2.5 text-[13px] font-medium text-[#F0F2F5] transition-colors hover:border-[#8B949E]/50 hover:bg-[#1C2128]"
              >
                <span>Lihat Dokumen Office</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 1px Hairline Divider */}
        <div className="mx-auto max-w-[1200px] px-4 lg:px-6">
          <div className="h-px w-full bg-[#21262D]" />
        </div>

        {/* 3 Hairline Workspace Cards */}
        <section className="mx-auto max-w-[1200px] px-4 py-12 lg:px-6 lg:py-16">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#8B949E]">
              Workspaces
            </h2>
            <span className="font-mono text-xs text-[#6E7681]">
              {counts.cad} CAD · {counts['admin-docs']} Docs ·{' '}
              {counts.webdev + counts.gallery} Web &amp; Galeri
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Card 1: 3D Design Viewer */}
            <div className="flex flex-col rounded-[8px] border border-[#21262D] bg-[#14171D] p-5 transition-colors hover:border-[#30363D]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#161B22] text-[#F0F2F5]">
                    <Box className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold tracking-tight text-[#F0F2F5]">
                      3D Design Viewer
                    </h3>
                    <p className="font-mono text-[11px] text-[#6E7681]">
                      /cad · WebGL STL
                    </p>
                  </div>
                </div>
                <span className="rounded-[4px] border border-[#21262D] bg-[#161B22] px-2 py-0.5 font-mono text-[11px] text-[#8B949E]">
                  {counts.cad}
                </span>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-[#8B949E]">
                Viewport Three.js interaktif untuk model STL SolidCraft dengan
                orbit, wireframe, spesifikasi dimensi, dan daftar BOM.
              </p>

              <ul className="mt-4 divide-y divide-[#21262D] border-t border-[#21262D]">
                {cadItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/cad/${item.slug}`}
                      className="group flex items-center justify-between gap-2 py-2.5 text-[13px] transition-colors hover:text-[#2F81F7]"
                    >
                      <span className="truncate font-medium text-[#F0F2F5] group-hover:text-[#2F81F7]">
                        {item.title}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-[#6E7681]">
                        {item.cadMeta?.modelSize ?? item.cadMeta?.revision ?? 'CAD'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-4">
                <Link
                  href="/cad"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F81F7] hover:underline"
                >
                  <span>Buka semua model 3D</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Card 2: Dokumen Administrasi */}
            <div className="flex flex-col rounded-[8px] border border-[#21262D] bg-[#14171D] p-5 transition-colors hover:border-[#30363D]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#161B22] text-[#F0F2F5]">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold tracking-tight text-[#F0F2F5]">
                      Dokumen Administrasi
                    </h3>
                    <p className="font-mono text-[11px] text-[#6E7681]">
                      /admin-docs · Fluent Light
                    </p>
                  </div>
                </div>
                <span className="rounded-[4px] border border-[#21262D] bg-[#161B22] px-2 py-0.5 font-mono text-[11px] text-[#8B949E]">
                  {counts['admin-docs']}
                </span>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-[#8B949E]">
                Ruang baca terang bergaya Microsoft 365 untuk SOP Word, register
                Excel berformula, slide PowerPoint, dan diagram Visio.
              </p>

              <ul className="mt-4 divide-y divide-[#21262D] border-t border-[#21262D]">
                {docItems.map((doc) => (
                  <li key={doc.id}>
                    <Link
                      href={`/admin-docs/${doc.slug}`}
                      className="group flex items-center justify-between gap-2 py-2.5 text-[13px] transition-colors"
                    >
                      <span className="truncate font-medium text-[#F0F2F5] group-hover:text-[#2F81F7]">
                        {doc.title}
                      </span>
                      <span className="shrink-0 rounded-[4px] bg-[#161B22] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#8B949E]">
                        {doc.officeMeta?.appType ?? 'doc'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-4">
                <Link
                  href="/admin-docs"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F81F7] hover:underline"
                >
                  <span>Buka pustaka dokumen</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Card 3: Web Dev & Galeri */}
            <div className="flex flex-col rounded-[8px] border border-[#21262D] bg-[#14171D] p-5 transition-colors hover:border-[#30363D]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#161B22] text-[#F0F2F5]">
                    <Code2 className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold tracking-tight text-[#F0F2F5]">
                      Web Dev &amp; Galeri
                    </h3>
                    <p className="font-mono text-[11px] text-[#6E7681]">
                      /webdev · /gallery
                    </p>
                  </div>
                </div>
                <span className="rounded-[4px] border border-[#21262D] bg-[#161B22] px-2 py-0.5 font-mono text-[11px] text-[#8B949E]">
                  {counts.webdev + counts.gallery}
                </span>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-[#8B949E]">
                Studi kasus aplikasi web, arsitektur REST API, dan galeri render
                3D resolusi tinggi lengkap dengan kredit pemodelan.
              </p>

              <ul className="mt-4 divide-y divide-[#21262D] border-t border-[#21262D]">
                {webItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/webdev/${item.slug}`}
                      className="group flex items-center justify-between gap-2 py-2.5 text-[13px] transition-colors"
                    >
                      <span className="truncate font-medium text-[#F0F2F5] group-hover:text-[#2F81F7]">
                        {item.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] uppercase text-[#6E7681]">
                        WEB
                      </span>
                    </Link>
                  </li>
                ))}
                {galleryItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      href="/gallery"
                      className="group flex items-center justify-between gap-2 py-2.5 text-[13px] transition-colors"
                    >
                      <span className="truncate font-medium text-[#F0F2F5] group-hover:text-[#2F81F7]">
                        {item.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] uppercase text-[#6E7681]">
                        RENDER
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex items-center gap-4 pt-4">
                <Link
                  href="/webdev"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F81F7] hover:underline"
                >
                  <span>Web Dev</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/gallery"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B949E] hover:text-[#F0F2F5]"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Galeri 3D</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer profile={profile} settings={settings} variant="dark" />
    </div>
  );
}
