"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { AccountingIllustration } from "@/components/accounting-illustration";
import Link from "next/link";
import { StudioHeading, StudioPage } from "@/components/studio-page";
import { Sidebar, SidebarLink } from "@/components/ui/sidebar";
import { FileUpload } from "@/components/ui/file-upload";
import { StatefulButton } from "@/components/ui/stateful-button";
import { Card } from "@/components/ui/card";
import { Metric } from "@/components/ui/metric";
import { ImportMapping } from "@/components/import-mapping";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { NoticeCarousel, StudioCarousel } from "@/components/notice-carousel";
import { WorkspaceToast, type ToastKind } from "@/components/workspace-toast";
import { WorkspaceBanner } from "@/components/workspace-banner";
import { CostAnalytics } from "@/components/cost-analytics";
import { BrandMark } from "@/components/brand-mark";
import type { Comparison, CostPeriod } from "@/lib/cost-demo";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button as ShadcnButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";


import { Icon, IconCredit } from "@/components/ui/icon";

type Area = "overview" | "tasks" | "assets" | "analytics" | "imports" | "team";
type ToastState = { id: number; kind: ToastKind; message: string };

const nav = [
  { id: "overview", label: "Command center", shortLabel: "Beranda", icon: "home" },
  { id: "tasks", label: "Tugas & workload", shortLabel: "Tugas", icon: "tasks" },
  { id: "assets", label: "Asset 360", shortLabel: "Aset", icon: "asset" },
  { id: "analytics", label: "Cost analytics", shortLabel: "Biaya", icon: "analytics" },
  { id: "imports", label: "Impor data", shortLabel: "Impor", icon: "file" },
  { id: "team", label: "Tim & akses", shortLabel: "Tim", icon: "people" },
] as const;
const tasks = [
  { name: "Rekonsiliasi akun beban dibayar di muka", code: "FA-2026-084", section: "Financial Accounting", person: "Nadia Putri", initials: "NP", due: "Hari ini, 16:00", status: "In Progress", tone: "progress" },
  { name: "Validasi mapping equipment site Cikarang", code: "AS-2026-031", section: "Asset 360", person: "Rizky Ananda", initials: "RA", due: "Hari ini, 17:30", status: "Waiting / Blocked", tone: "blocked" },
  { name: "Analisis kenaikan biaya utilitas Q3", code: "CA-2026-027", section: "Cost Accounting", person: "Dimas Prakoso", initials: "DP", due: "Besok, 12:00", status: "In Review", tone: "review" },
  { name: "Review jurnal akrual vendor", code: "FA-2026-079", section: "Verification 2", person: "Nadia Putri", initials: "NP", due: "24 Nov 2026", status: "New", tone: "new" },
  { name: "Penyusunan laporan manajemen Oktober", code: "RP-2026-018", section: "Internal Reporting", person: "Sari Wulandari", initials: "SW", due: "25 Nov 2026", status: "In Progress", tone: "progress" },
];
const assetRows = [
  { id: "AS-100482", name: "HVAC Main Plant", equipment: "EQ-450188 · EQ-450191", location: "Cikarang · Building A", owner: "Facility Operations", status: "Mapped" },
  { id: "AS-100537", name: "Conveyor Assembly Line 2", equipment: "EQ-450207 · EQ-450209 · +2", location: "Karawang · Line 2", owner: "Manufacturing", status: "Mapped" },
  { id: "AS-100611", name: "Backup Generator 800kVA", equipment: "—", location: "Surabaya · Utility", owner: "Infrastructure", status: "Unmapped" },
  { id: "AS-100748", name: "Packaging Line Sensor", equipment: "EQ-450812", location: "Cikarang · Building C", owner: "Manufacturing", status: "Review" },
] as const;

const assetStatusLabels = {
  Mapped: "Terpetakan",
  Unmapped: "Belum dipetakan",
  Review: "Perlu review",
};


const capacity = [
  { name: "Nadia Putri", used: 35, role: "PIC · Financial Accounting", initials: "NP" },
  { name: "Rizky Ananda", used: 31, role: "PIC · Asset & Reconciliation", initials: "RA" },
  { name: "Dimas Prakoso", used: 25, role: "PIC · Cost Accounting", initials: "DP" },
  { name: "Sari Wulandari", used: 20, role: "Manager · Internal Reporting", initials: "SW" },
];
const weeklyCapacity = 40;
const usedHours = capacity.reduce((total, person) => total + person.used, 0);
const teamHours = capacity.length * weeklyCapacity;
const utilization = Math.round(usedHours / teamHours * 100);
const summary = { completed: 84, target: 92, active: 28, attention: 4, exceptions: 12, highImpact: 3 };

const importSteps = ["Unggah berkas", "Petakan kolom", "Tinjau data", "Simpan"];

function Brand() {
  return <div className="brand-lockup"><div className="brand-mark"><BrandMark className="brand-symbol" /></div><span className="brand-title">Digital Accounting</span></div>;
}

function Button({ children, onClick, variant = "primary", className = "", type = "button", disabled = false }: { children: React.ReactNode; onClick?: (event: MouseEvent<HTMLButtonElement>) => void; variant?: "primary" | "secondary" | "quiet"; className?: string; type?: "button" | "submit"; disabled?: boolean }) {
  const uiVariant = variant === "secondary" ? "outline" : variant === "quiet" ? "ghost" : "default";
  return <ShadcnButton type={type} onClick={onClick} disabled={disabled} variant={uiVariant} className={`action-button ${variant} ${className}`}>{children}</ShadcnButton>;
}
function Status({ children, tone }: { children: string; tone: string }) { return <Badge variant="outline" className={`status-pill status-${tone}`}>{children}</Badge>; }
export default function Home() {
  const searchInput = useRef<HTMLInputElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const taskTrigger = useRef<HTMLButtonElement>(null);
  const assetTrigger = useRef<HTMLButtonElement>(null);
  const taskNameInput = useRef<HTMLInputElement>(null);
  const toastId = useRef(0);
  const [active, setActive] = useState<Area>("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [overviewBanner, setOverviewBanner] = useState(true);
  const [assetBanner, setAssetBanner] = useState(true);
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState<CostPeriod>("Oktober 2026");
  const [comparison, setComparison] = useState<Comparison>("MoM");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ headers: string[]; preview: Record<string, unknown>[]; rowCount: number; requiredFields: string[]; missing: string[]; suggestedMapping: Record<string, string>; validCount: number; type: string } | null>(null);
  const [importType, setImportType] = useState("FINANCIAL_LINES");
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [commitBusy, setCommitBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [taskName, setTaskName] = useState("");
  const [newTasks, setNewTasks] = useState<typeof tasks[number][]>([]);
  const [section, setSection] = useState("Financial Accounting");
  const [deadline, setDeadline] = useState("");
  const [effort, setEffort] = useState("4");
  const [taskFilter, setTaskFilter] = useState("Semua status");
  const [assetFilter, setAssetFilter] = useState("Semua pemetaan");
  const [selectedAsset, setSelectedAsset] = useState<typeof assetRows[number] | null>(null);
  const [taskBusy, setTaskBusy] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);

  function openTask(event: MouseEvent<HTMLButtonElement>) {
    taskTrigger.current = event.currentTarget;
    setTaskError(null);
    setModal(true);
  }

  function changeTaskDialog(open: boolean) {
    if (open || !taskBusy) setModal(open);
  }

  function navigate(area: Area) {
    setActive(area);
    setQuery("");
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredTasks = useMemo(() => [...newTasks, ...tasks].filter((t) => `${t.name} ${t.code} ${t.person} ${t.section}`.toLowerCase().includes(query.toLowerCase()) && (active !== "tasks" || taskFilter === "Semua status" || t.status === taskFilter)), [query, taskFilter, newTasks, active]);
  const filteredAssets = assetRows.filter((row) => (assetFilter === "Semua pemetaan" || row.status === assetFilter) && `${row.id} ${row.name} ${row.location} ${row.equipment}`.toLowerCase().includes(query.toLowerCase()));
  function showToast(message: string, kind: ToastKind = "info") {
    toastId.current += 1;
    setToast({ id: toastId.current, message, kind });
  }
  const dismissToast = useCallback(() => setToast(null), []);

  function clearImportError() {
    setToast((current) => current?.kind === "error" ? null : current);
  }

  function resetPreview() {
    setPreview(null);
    clearImportError();
  }

  async function previewImport() {
    if (!file || uploadBusy || commitBusy) return;
    setUploadBusy(true);
    clearImportError();
    const body = new FormData(); body.set("file", file); body.set("type", importType);
    try {
      const response = await fetch("/api/imports/preview", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "File tidak dapat dibaca.");
      setPreview(data);
      setColumnMapping(data.suggestedMapping ?? {});
    } catch (error) {
      const message = error instanceof Error ? error.message : "Pratinjau gagal dimuat.";
      showToast(message, "error");
    }
    finally { setUploadBusy(false); }
  }
  async function commitImport() {
    if (!file || !preview || commitBusy || uploadBusy) return;
    setCommitBusy(true);
    clearImportError();
    const body = new FormData(); body.set("file", file); body.set("type", importType); body.set("mapping", JSON.stringify(columnMapping));
    try {
      const response = await fetch("/api/imports/commit", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Impor tidak dapat disimpan.");
      showToast(`${data.validCount ?? preview.validCount} baris valid diimpor.`, "success");
      setPreview(null); setFile(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impor gagal disimpan.";
      showToast(message, "error");
    }
    finally { setCommitBusy(false); }
  }
  async function submitTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (taskBusy) return;
    setTaskBusy(true);
    setTaskError(null);
    const payload = { title: taskName.trim(), category: section, deadline: deadline ? new Date(`${deadline}T23:59:00`).toISOString() : null, estimatedHours: Number(effort) };
    try {
      const response = await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (response.status === 401 ? "Masuk ke workspace agar pekerjaan tersimpan." : "Pekerjaan tidak dapat disimpan."));
      setNewTasks((current) => [{ name: taskName, code: data.task?.id?.slice(-8).toUpperCase() ?? "BARU", section, person: "Accounting Preview", initials: "AP", due: deadline || "Belum ditentukan", status: "New", tone: "new" }, ...current]);
      setModal(false); setTaskName(""); showToast("Pekerjaan tersimpan.", "success");
    } catch (error) { setTaskError(error instanceof Error ? error.message : "Pekerjaan tidak dapat disimpan."); }
    finally { setTaskBusy(false); }
  }

  function showAsset(event: MouseEvent<HTMLButtonElement>, asset: typeof assetRows[number]) {
    assetTrigger.current = event.currentTarget;
    setSelectedAsset(asset);
  }

  function jumpToAssetFilter(status: keyof typeof assetStatusLabels) {
    setAssetFilter(status);
    document.getElementById("asset-filter")?.focus();
  }

  const importReady = preview?.requiredFields.every((field) => Boolean(columnMapping[field]));
  const originalMapping = preview?.requiredFields.every((field) => columnMapping[field] === preview.suggestedMapping[field]);
  const previewRows = preview?.preview.slice(0, 5) ?? [];
  const importStage = commitBusy ? 3 : preview ? (importReady ? 2 : 1) : 0;

  return <div className="app-shell studio-shell">
    <a href="#workspace-content" className="skip-link">Langsung ke konten</a>
    <Sidebar open={mobileOpen} onOpenChange={setMobileOpen} triggerRef={menuButton}>
      <Brand />
      <nav className="nav-scroll" aria-label="Navigasi utama">
        {nav.map(({ id, label, shortLabel, icon }) => (
          <SidebarLink key={id} icon={<Icon name={icon} size={24} />} label={label} shortLabel={shortLabel} active={active === id} onClick={() => navigate(id)} />
        ))}
      </nav>
      <div className="sidebar-bottom">
        <Link className="drawer-login" href="/login">Masuk ke workspace</Link>
        <div className="sidebar-user">
          <Avatar className="avatar"><AvatarFallback>AP</AvatarFallback></Avatar>
          <div className="sidebar-user-meta"><span className="sidebar-user-name">Accounting Preview</span><span className="sidebar-user-role">Manager</span></div>
          <ShadcnButton variant="ghost" size="unset" className="sidebar-signout" aria-label="Buka tim dan akses" onClick={() => navigate("team")}><Icon name="settings" size={22} /></ShadcnButton>
        </div>
      </div>
    </Sidebar>
    <main className="main-frame">
      <header className="topbar">
        <div className="topbar-left">
          <ShadcnButton ref={menuButton} variant="ghost" size="unset" aria-label="Buka navigasi" aria-controls="workspace-navigation" aria-expanded={mobileOpen} className="mobile-menu-button" onClick={() => setMobileOpen(true)}><Icon name="menu" size={18} /></ShadcnButton>
          <span className="studio-mobile-brand">Accounting</span>
          <Label className="global-search">
            <Icon name="search" size={15} />
            <Input className="workspace-search-input" ref={searchInput} aria-label={active === "assets" ? "Cari aset" : "Cari pekerjaan"} placeholder={active === "assets" ? "Cari aset" : "Cari pekerjaan"} title={active === "assets" ? "ID, aset, equipment, atau lokasi" : "Pekerjaan, kode, PIC, atau section"} value={query} onChange={(event) => {
              setQuery(event.target.value);
              if (active !== "assets" && active !== "tasks" && active !== "overview") setActive("tasks");
            }} />
            <kbd>Ctrl K</kbd>
          </Label>
        </div>
        <div className="topbar-right">
          <Badge variant="outline" className="simulation-badge"><i className="simulation-dot" /> DATA SIMULASI</Badge>
          <ShadcnButton variant="ghost" size="unset" className="icon-button notification" aria-label="Notifikasi" onClick={() => showToast("Belum ada notifikasi baru.")}><Icon name="bell" size={23} /></ShadcnButton>
          <Link href="/login" className="topbar-avatar" aria-label="Masuk ke workspace">AP</Link>
        </div>
      </header>
      <div id="workspace-content" className="page-content" tabIndex={-1}>
        {active === "overview" && <Overview setActive={navigate} openModal={openTask} banner={overviewBanner} onDismissBanner={() => setOverviewBanner(false)} rows={filteredTasks} />}
        {active === "tasks" && (
          <StudioPage className="studio-tasks">
            <StudioHeading title="Pekerjaan tim">
              <Button onClick={openTask}><Icon name="add" size={16} /> Buat pekerjaan</Button>
            </StudioHeading>
            <div className="studio-split studio-task-layout">
              <Card as="section" className="surface studio-directory">
                <div className="studio-panel-heading">
                  <span role="status" className="result-count">{filteredTasks.length > 0 && `${filteredTasks.length} pekerjaan`}</span>
                  <Select className="field-control filter-select" aria-label="Filter status" value={taskFilter} onValueChange={setTaskFilter}
                  options={["Semua status", "New", "Assigned", "In Progress", "Waiting / Blocked", "In Review", "Completed"]} />
                </div>
                <TaskTable rows={filteredTasks} filtered={Boolean(query.trim()) || taskFilter !== "Semua status"} />
              </Card>
              <aside className="studio-context">
                <Card as="section" className="surface surface-pad capacity-panel">
                  <Capacity />
                </Card>
                <div data-aos="studio-reveal">
                  <StudioCarousel title="Panduan status" slides={[
                    { title: "Waiting / Blocked", description: "Tanyakan kepada PIC apa yang menghambat pekerjaan." },
                    { title: "In Review", description: "Periksa hasil kerja dan dokumen pendukung sebelum menyetujui." },
                  ]} />
                </div>
              </aside>
            </div>
          </StudioPage>
        )}
        {active === "assets" && (
          <StudioPage className="studio-assets">
            <StudioHeading title="Mapping aset & equipment">
              <Button onClick={() => navigate("imports")}><Icon name="upload" size={20} /> Buka impor data</Button>
            </StudioHeading>
            <Card as="section" className="surface studio-directory studio-asset-directory">
              <div className="studio-panel-heading">
                <span role="status" className="result-count">{filteredAssets.length > 0 && `${filteredAssets.length} aset ditampilkan`}</span>
                <Select id="asset-filter" className="field-control filter-select" aria-label="Filter pemetaan" value={assetFilter} onValueChange={setAssetFilter}
                  options={["Semua pemetaan", ...Object.entries(assetStatusLabels).map(([value, label]) => ({ value, label }))]} />
              </div>
              <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabel direktori aset">
                <Table className="data-table asset-table">
                  <TableHeader><TableRow><TableHead scope="col">ASET SAP</TableHead><TableHead scope="col">STATUS MAPPING</TableHead><TableHead scope="col">EQUIPMENT SAP</TableHead><TableHead scope="col">LOKASI</TableHead><TableHead scope="col">PEMILIK</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {filteredAssets.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <ShadcnButton variant="link" size="unset" className="asset-record" aria-label={`Lihat detail ${row.id}`} onClick={(event) => showAsset(event, row)}>
                            <span className="mono">{row.id}</span><strong>{row.name}</strong><Icon name="arrow" size={14} />
                          </ShadcnButton>
                        </TableCell>
                        <TableCell><Status tone={row.status === "Mapped" ? "complete" : row.status === "Review" ? "review" : "blocked"}>{assetStatusLabels[row.status]}</Status></TableCell>
                        <TableCell className="mono">{row.equipment}</TableCell><TableCell>{row.location}</TableCell><TableCell>{row.owner}</TableCell>
                      </TableRow>
                    ))}
                    {!filteredAssets.length && <TableRow><TableCell colSpan={5} className="empty-table"><AccountingIllustration scene="asset" />Tidak ada aset sesuai pencarian atau filter.</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </div>
            </Card>
            <div className="studio-split studio-asset-support" data-aos="studio-reveal">
              <div>
                {assetBanner && <WorkspaceBanner tone="warning" title="Master SAP tetap sumber utama" onDismiss={() => setAssetBanner(false)}>Pemetaan hanya mencatat riwayat dan periode berlaku.</WorkspaceBanner>}
                <div className="studio-facts">
                  <span><strong>1.284</strong> Aset pada snapshot SAP</span>
                  <span><strong>96,4%</strong> Terpetakan</span>
                  <span><strong>31</strong> Belum dipetakan</span>
                  <span><strong>15</strong> Pengecualian</span>
                </div>
              </div>
              <StudioCarousel title="Status pemetaan" slides={[
                { title: "Terpetakan", description: "Setidaknya satu equipment tertaut.", action: { label: "Terapkan filter", onClick: () => jumpToAssetFilter("Mapped") } },
                { title: "Belum dipetakan", description: "Cari pasangan berdasarkan ID dan lokasi.", action: { label: "Terapkan filter", onClick: () => jumpToAssetFilter("Unmapped") } },
                { title: "Perlu review", description: "Periksa pengecualian lokasi, pemilik, atau status equipment.", tone: "warning", action: { label: "Terapkan filter", onClick: () => jumpToAssetFilter("Review") } },
              ]} />
            </div>
          </StudioPage>
        )}
        {active === "analytics" && <CostAnalytics period={period} setPeriod={setPeriod} comparison={comparison} setComparison={setComparison} showToast={showToast} />}
        {active === "imports" && (
          <StudioPage className="studio-imports">
            <StudioHeading title="Impor data SAP" />
            <ol className="studio-steps d-steps" aria-label="Tahapan impor">
              {importSteps.map((step, index) => <li key={step} className="d-step" data-complete={index < importStage || undefined} aria-current={index === importStage ? "step" : undefined}>{step}</li>)}
            </ol>
            <div className="import-layout">
              <Card as="section" className="surface surface-pad">
                <Label className="field-label" htmlFor="import-type">Jenis data</Label>
                <Select id="import-type" className="field-control import-type" disabled={uploadBusy || commitBusy} value={importType} onValueChange={(value) => { setImportType(value); resetPreview(); }}
                  options={[
                    { value: "FINANCIAL_LINES", label: "Cost Analytics · GL / CO / MM" },
                    { value: "ASSETS", label: "Asset 360 · SAP Asset" },
                    { value: "EQUIPMENT", label: "Asset 360 · Equipment" },
                  ]} />
                <FileUpload file={file} disabled={uploadBusy || commitBusy} onChange={(next) => { setFile(next); resetPreview(); }} />
                <StatefulButton className="action-button primary full-button" onClick={previewImport} loading={uploadBusy} pendingLabel="Membaca berkas…" disabled={!file || commitBusy}>{preview ? "Muat ulang pratinjau" : "Tampilkan pratinjau"}</StatefulButton>
              </Card>
              <aside className="studio-import-context" data-aos="studio-reveal">
                <div className="import-art"><AccountingIllustration scene="import" /></div>
                <StudioCarousel title="Panduan impor" slides={[
                  { title: "Baris pertama", description: "Isi dengan nama kolom agar sistem bisa mengenali data." },
                  { title: "Kolom sumber", description: "Pilih kolom tujuan untuk menyorot pasangannya di tabel." },
                  { title: "Penyimpanan", description: "Data masuk ke workspace setelah Anda mengonfirmasi impor." },
                ]} />
              </aside>
            </div>
            {preview && <Card as="section" className="surface studio-directory preview-panel">
              <div className="studio-panel-heading">
                <div>
                  <h2>Kolom wajib</h2>
                  <p>
                    {!importReady ? "Lengkapi pemetaan untuk melanjutkan."
                      : !originalMapping ? "Pemetaan baru akan divalidasi saat konfirmasi."
                      : preview.validCount === preview.rowCount ? `${preview.rowCount} baris lolos validasi awal.`
                      : `${preview.validCount} dari ${preview.rowCount} baris lolos validasi awal.`}
                    {preview.rowCount > previewRows.length && ` Menampilkan ${previewRows.length} baris pertama.`}
                  </p>
                </div>
                <StatefulButton className="action-button primary" onClick={commitImport} loading={commitBusy} pendingLabel="Menyimpan impor…" disabled={uploadBusy || !importReady}>Konfirmasi impor</StatefulButton>
              </div>
              <ImportMapping
                fields={preview.requiredFields}
                headers={preview.headers}
                rows={previewRows}
                mapping={columnMapping}
                disabled={commitBusy || uploadBusy}
                onMap={(field, value) => {
                  clearImportError();
                  setColumnMapping((current) => ({ ...current, [field]: value }));
                }}
              />
            </Card>}
          </StudioPage>
        )}
        {active === "team" && (
          <StudioPage className="studio-team">
            <StudioHeading title="Tim Accounting">
              <Button onClick={() => showToast("Pembuatan akun tersedia setelah Admin masuk.", "warning")}><Icon name="add" size={16} /> Undang anggota</Button>
            </StudioHeading>
            <div className="studio-split studio-team-layout">
              <Card as="section" className="surface studio-directory">
                <div className="studio-panel-heading"><h2>Kapasitas mingguan</h2><span className="result-count">{weeklyCapacity} jam per orang</span></div>
                <div className="team-list studio-roster">
                  {capacity.map((person) => {
                    const load = Math.round(person.used / weeklyCapacity * 100);
                    return <div className="team-row" key={person.name}>
                      <Avatar className="person-mini large" aria-hidden="true"><AvatarFallback>{person.initials}</AvatarFallback></Avatar>
                      <div className="team-member"><strong>{person.name}</strong><small>{person.role}</small></div>
                      <span className="allocation-hours">{person.used} jam</span>
                      <span className={`load-label ${load > 85 ? "load-high" : ""}`}>{load}%</span>
                      <Progress value={load} aria-label={`Kapasitas ${person.name}`} aria-valuetext={`${person.used} dari ${weeklyCapacity} jam · ${load}%`} className="progress-track team-progress" indicatorClassName={`progress-value ${load > 85 ? "high" : ""}`} />
                    </div>;
                  })}
                </div>
              </Card>
              <div data-aos="studio-reveal">
                <StudioCarousel title="Peran & akses" slides={[
                  { title: "Admin", description: "Kelola akun pengguna dan akses impor data." },
                  { title: "Manager", description: "Atur penugasan dan tinjau beban kerja tim." },
                  { title: "PIC", description: "Catat dan perbarui status pekerjaan sendiri." },
                ]} />
              </div>
            </div>
          </StudioPage>
        )}
      </div>
      <footer className="page-footer"><IconCredit /></footer>
    </main>
    <Dialog open={modal} onOpenChange={changeTaskDialog}>
      <DialogContent showCloseButton={false} initialFocus={taskNameInput} finalFocus={taskTrigger}>
        <div className="modal-head">
          <div>
            <DialogTitle>Buat pekerjaan</DialogTitle>
            {!taskError && <DialogDescription>Masuk untuk menyimpan pekerjaan.</DialogDescription>}
          </div>
          <DialogClose className="icon-button" aria-label="Tutup" disabled={taskBusy}>
            <Icon name="close" size={18} />
          </DialogClose>
        </div>
        <form onSubmit={submitTask} className="modal-body">
          {taskError && <Alert role="alert" className="modal-error">{taskError}</Alert>}
          <Label className="field-label" htmlFor="task-name">Nama pekerjaan <span className="required">*</span></Label>
          <Input id="task-name" ref={taskNameInput} disabled={taskBusy} className="field-control" maxLength={200} required aria-invalid={taskName.length > 0 && !taskName.trim()} aria-describedby={taskName.length > 0 && !taskName.trim() ? "task-name-error" : undefined} placeholder="Contoh: Rekonsiliasi akun bank" value={taskName} onChange={(e) => setTaskName(e.target.value)} />
          {taskName.length > 0 && !taskName.trim() && <p id="task-name-error" className="file-upload-error" role="alert">Masukkan nama pekerjaan selain spasi.</p>}
          <div className="form-grid">
            <div>
              <Label className="field-label" htmlFor="task-section">Section</Label>
              <Select id="task-section" disabled={taskBusy} className="field-control" value={section} onValueChange={setSection}
                  options={["Verification 1", "Verification 2", "Financial Accounting", "Cost Accounting", "Reconciliation", "Internal Reporting", "External Reporting"]} />
            </div>
            <div>
              <Label className="field-label" htmlFor="task-effort">Estimasi jam</Label>
              <Input id="task-effort" disabled={taskBusy} type="number" min="0.5" step="0.5" className="field-control" value={effort} onChange={(e) => setEffort(e.target.value)} />
            </div>
            <div className="form-span">
              <Label className="field-label" htmlFor="task-deadline">Tenggat</Label>
              <Input id="task-deadline" disabled={taskBusy} type="date" className="field-control" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>
          <div className="modal-actions">
            <Button variant="secondary" disabled={taskBusy} onClick={() => changeTaskDialog(false)}>Batal</Button>
            <StatefulButton type="submit" loading={taskBusy} pendingLabel="Menyimpan…" disabled={!taskName.trim()} className="action-button primary">
              Simpan pekerjaan
            </StatefulButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
    <Sheet open={selectedAsset !== null} onOpenChange={(open) => { if (!open) setSelectedAsset(null); }}>
      <SheetContent className="studio-asset-sheet" finalFocus={assetTrigger}>
        <div className="modal-head">
          <div>
            <SheetTitle className="modal-title">{selectedAsset?.name}</SheetTitle>
            <SheetDescription>Data simulasi</SheetDescription>
          </div>
          <SheetClose className="icon-button" aria-label="Tutup detail aset"><Icon name="close" size={18} /></SheetClose>
        </div>
        {selectedAsset && (
          <div className="modal-body">
            <figure className="asset-map-guide"><AccountingIllustration scene="asset" className="asset-map-art" /><figcaption>Contoh struktur pemetaan</figcaption></figure>
            <dl className="asset-detail-list">
              <div><dt>ID aset SAP</dt><dd className="mono">{selectedAsset.id}</dd></div>
              <div><dt>Equipment tertaut</dt><dd className="mono">{selectedAsset.equipment}</dd></div>
              <div><dt>Lokasi</dt><dd>{selectedAsset.location}</dd></div>
              <div><dt>Pemilik</dt><dd>{selectedAsset.owner}</dd></div>
              <div><dt>Status pemetaan</dt><dd>{assetStatusLabels[selectedAsset.status]}</dd></div>
            </dl>
            <p className="field-help">Riwayat perubahan tersedia setelah data sumber diimpor.</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
    {toast && <WorkspaceToast key={toast.id} kind={toast.kind} message={toast.message} onDismiss={dismissToast} />}
  </div>;
}

function Overview({ setActive, openModal, banner, onDismissBanner, rows }: {
  setActive: (area: Area) => void;
  openModal: (event: MouseEvent<HTMLButtonElement>) => void;
  banner: boolean;
  onDismissBanner: () => void;
  rows: typeof tasks;
}) {
  const exceptions = [
    { area: "assets", label: "Equipment tanpa aset SAP", detail: "Periksa ID dan lokasi", impact: "7 item" },
    { area: "tasks", label: "Menunggu review", detail: "2 melewati tenggat", impact: "4 item" },
    { area: "analytics", label: "Biaya utilitas naik", detail: "CKG-02 · +18,6% bulan ini", impact: "Rp 286 jt" },
  ] as const;

  return (
    <StudioPage className="studio-overview">
      <StudioHeading title="Antrean kerja Accounting">
        <Button onClick={openModal}><Icon name="add" size={16} /> Buat pekerjaan</Button>
      </StudioHeading>
      <section className="studio-brief-grid" aria-label="Ringkasan operasional">
        <Metric tone="success" label="Selesai bulan ini" value={summary.completed}
          part={summary.completed} total={summary.target} note={`Dari target ${summary.target}`} />
        <Metric tone="neutral" label="Pekerjaan aktif" value={summary.active}
          part={summary.attention} total={summary.active} note={`${summary.attention} perlu perhatian`} />
        <Metric tone="warning" label="Utilisasi tim" value={utilization} unit="%"
          part={usedHours} total={teamHours} note={`${usedHours} dari ${teamHours} jam`} />
        <Metric tone="danger" label="Pengecualian" value={summary.exceptions}
          part={summary.highImpact} total={summary.exceptions} note={`${summary.highImpact} berdampak tinggi`} />
      </section>
      <div className="studio-split studio-overview-layout">
        <Card as="article" className="surface task-queue-panel">
          <div className="section-title">
            <h2>Prioritas hari ini</h2>
            <ShadcnButton variant="ghost" size="unset" className="section-link" onClick={() => setActive("tasks")}>
              Semua pekerjaan <Icon name="arrow" size={14} />
            </ShadcnButton>
          </div>
          <TaskTable rows={rows.slice(0, 5)} />
        </Card>
        <aside className="studio-context" aria-label="Konteks antrean">
          <Card as="article" className="surface surface-pad capacity-panel">
            <Capacity />
            <ShadcnButton variant="ghost" size="unset" className="capacity-link" onClick={() => setActive("team")}>
              Lihat peran tim <Icon name="arrow" size={13} />
            </ShadcnButton>
          </Card>
          {banner && <NoticeCarousel onImport={() => setActive("imports")} onAssets={() => setActive("assets")} onDismiss={onDismissBanner} />}
        </aside>
      </div>
      <div className="studio-overview-followup" data-aos="studio-reveal">
          <Card as="article" className="surface surface-pad exception-panel">
            <div className="section-title"><h2>Perlu ditinjau</h2></div>
            <div className="exception-list">
              {exceptions.map(({ area, label, detail, impact }) => (
                <ShadcnButton key={area} variant="ghost" size="unset" className="exception-row" onClick={() => setActive(area)}>
                  <span className="exception-text"><strong>{label}</strong><small>{detail}</small></span>
                  <span className="exception-impact">{impact}</span>
                  <Icon name="arrow" className="exception-arrow" size={14} />
                </ShadcnButton>
              ))}
            </div>
          </Card>
      </div>
    </StudioPage>
  );
}

function TaskTable({ rows, filtered = true }: { rows: typeof tasks; filtered?: boolean }) {
  return <div className="table-wrap"><Table className="priority-table"><TableHeader><TableRow><TableHead scope="col">PEKERJAAN</TableHead><TableHead scope="col">PIC</TableHead><TableHead scope="col">TENGGAT</TableHead><TableHead scope="col">STATUS</TableHead></TableRow></TableHeader><TableBody>{rows.length ? rows.map((task) => <TableRow key={task.code}><TableCell><div className="task-name">{task.name}</div><div className="task-sub">{task.code} <span>·</span> {task.section}</div></TableCell><TableCell data-label="PIC"><div className="person-cell"><Avatar className="person-mini" aria-hidden="true"><AvatarFallback>{task.initials}</AvatarFallback></Avatar><span>{task.person}</span></div></TableCell><TableCell data-label="Tenggat" className="due-cell">{task.due}</TableCell><TableCell data-label="Status"><Status tone={task.tone}>{task.status}</Status></TableCell></TableRow>) : <TableRow><TableCell colSpan={4} className="empty-table"><AccountingIllustration scene="tasks" /><strong>{filtered ? "Tidak ada pekerjaan sesuai pencarian." : "Belum ada pekerjaan."}</strong><p>{filtered ? "Coba nama PIC, kode, atau status lain." : "Buat pekerjaan untuk mengisi daftar tim."}</p></TableCell></TableRow>}</TableBody></Table></div>;
}
function Capacity() {
  return <>
    <div className="section-title"><div><h2>Kapasitas mingguan</h2><p>{weeklyCapacity} jam per orang</p></div></div>
    <div className="capacity-list">{capacity.map((person) => (
    <div className="capacity-row" key={person.name}>
      <span className="capacity-name">{person.name}</span>
      <Progress value={person.used} max={weeklyCapacity} aria-label={`Kapasitas ${person.name}`} aria-valuetext={`${person.used} dari ${weeklyCapacity} jam`} className="capacity-track" indicatorClassName={`capacity-fill ${person.used >= 35 ? "critical" : ""}`} />
      <span className="capacity-label">{person.used} jam</span>
    </div>
  ))}</div>
  </>;
}
