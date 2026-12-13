"use client";

import dynamic from "next/dynamic";
import { AccountingIllustration } from "@/components/accounting-illustration";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { PeriodTabs } from "@/components/period-tabs";
import { WorkspaceBanner } from "@/components/workspace-banner";
import { StudioCarousel } from "@/components/notice-carousel";
import { StudioHeading, StudioPage } from "@/components/studio-page";
import type { ToastKind } from "@/components/workspace-toast";
import { costPeriods, formatAmount, formatChange, getCostSnapshot, type Comparison, type CostPeriod } from "@/lib/cost-demo";


function ChartLoading() {
  return <Skeleton className="cost-chart skeleton" role="status" aria-live="polite" aria-hidden={false}><span className="sr-only">Memuat grafik…</span></Skeleton>;
}
const CostTrendChart = dynamic(() => import("@/components/cost-charts").then((module) => module.CostTrendChart), { ssr: false, loading: ChartLoading });
const CostDriverChart = dynamic(() => import("@/components/cost-charts").then((module) => module.CostDriverChart), { ssr: false, loading: ChartLoading });

const transactions = [
  { account: "6102-100", name: "Biaya listrik & energi", center: "CKG-02", document: "1900084211", classification: "Utilitas", amount: 286400000 },
  { account: "6201-220", name: "Jasa pemeliharaan mesin", center: "KRG-01", document: "1900084188", classification: "Pemeliharaan", amount: 142250000 },
  { account: "5105-040", name: "Bahan pendukung produksi", center: "SBY-03", document: "1900083992", classification: "Material", amount: 94100000 },
];
const comparisons = ["MoM", "YoY", "YTD"] as const;

export function CostAnalytics({ period, setPeriod, comparison, setComparison, showToast }: {
  period: CostPeriod;
  setPeriod: (period: CostPeriod) => void;
  comparison: Comparison;
  setComparison: (comparison: Comparison) => void;
  showToast: (message: string, kind?: ToastKind) => void;
}) {
  const snapshot = getCostSnapshot(period, comparison);
  const hasDetails = period === "Oktober 2026";

  function exportTransactions() {
    const rows = [["Periode", "Akun", "Nama akun", "Cost center", "Dokumen", "Klasifikasi", "Jumlah IDR", "Sumber"],
      ...transactions.map((row) => ["2026.10", row.account, row.name, row.center, row.document, row.classification, String(row.amount), "SIMULASI"])];
    const csv = "\uFEFF" + rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "transaksi-simulasi-2026-10.csv";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`CSV siap diunduh · ${transactions.length} transaksi.`, "success");
  }

  return <StudioPage className="studio-analytics">
    <StudioHeading title="Analisis biaya">
      <div className="studio-analytics-controls">
        <Select aria-label="Periode analisis" className="field-control period-select" value={period} options={costPeriods} onValueChange={(value) => setPeriod(value as CostPeriod)} />
        <PeriodTabs value={comparison} onChange={setComparison} />
      </div>
    </StudioHeading>
    <div className="analytics-grid studio-split">
      <Card as="article" className="surface surface-pad studio-trend">
        <div className="section-title"><div><h2>{comparison === "YTD" ? "Akumulasi biaya" : "Tren biaya bulanan"}</h2><p>{snapshot.rangeLabel}</p></div></div>
        <dl key={period + comparison} className="studio-cost-figures">
          {[
            { label: "Total bulanan", value: `Rp ${formatAmount(snapshot.total)} M` },
            { label: `MoM · vs ${snapshot.previousMonth}`, value: formatChange(snapshot.mom) },
            { label: "YoY · vs 2025", value: formatChange(snapshot.yoy) },
            { label: "YTD", value: `Rp ${formatAmount(snapshot.ytd)} M` },
          ].map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <CostTrendChart period={period} comparison={comparison} />
      </Card>
      <aside className="studio-context">
        <Card as="article" className="surface surface-pad"><div className="section-title"><div><h2>Pendorong biaya</h2>{hasDetails && <p>Oktober vs September 2026</p>}</div></div>
          {hasDetails ? <CostDriverChart /> : <div className="empty-state"><h3>Rincian periode belum tersedia</h3><Button variant="outline" className="action-button secondary" onClick={() => setPeriod("Oktober 2026")}>Lihat Oktober 2026</Button></div>}
        </Card>
        <div className="period-guide" data-aos="studio-reveal">
          <AccountingIllustration scene="period" />
          <StudioCarousel title="Panduan perbandingan" selectedIndex={comparisons.indexOf(comparison)} onIndexChange={(index) => setComparison(comparisons[index])} slides={[
            { title: "MoM · Month over Month", description: "Dibandingkan dengan bulan sebelumnya." },
            { title: "YoY · Year over Year", description: "Dibandingkan dengan bulan yang sama tahun lalu." },
            { title: "YTD · Year to Date", description: "Total biaya sejak Januari hingga bulan terpilih." },
          ]} />
        </div>
      </aside>
    </div>
    {hasDetails && <>
      <WorkspaceBanner tone="warning" title="Utilitas CKG-02">Periksa tarif dan pemakaian untuk memastikan penyebab kenaikan biaya.</WorkspaceBanner>
      <Card as="article" className="surface surface-pad source-lines">
        <div className="section-title"><div><h2>Contoh transaksi · Oktober 2026</h2></div><Button variant="outline" className="action-button secondary" onClick={exportTransactions}><Icon name="download" size={18} /> Ekspor CSV</Button></div>
        <div className="table-wrap"><Table className="data-table"><TableHeader><TableRow><TableHead scope="col">AKUN</TableHead><TableHead scope="col">NAMA AKUN</TableHead><TableHead scope="col">COST CENTER</TableHead><TableHead scope="col">DOKUMEN</TableHead><TableHead scope="col">KLASIFIKASI</TableHead><TableHead scope="col" className="align-right">JUMLAH</TableHead></TableRow></TableHeader>
          <TableBody>{transactions.map((row) => <TableRow key={row.document}><TableCell className="mono">{row.account}</TableCell><TableCell>{row.name}</TableCell><TableCell className="mono">{row.center}</TableCell><TableCell className="mono">{row.document}</TableCell><TableCell><Badge className="classification-tag">{row.classification}</Badge></TableCell><TableCell className="amount-cell">Rp {formatAmount(row.amount)}</TableCell></TableRow>)}</TableBody>
        </Table></div>
      </Card>
    </>}
  </StudioPage>;
}
