"use client";

import { useRef, useState } from "react";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type MappingProps = {
  fields: string[];
  headers: string[];
  rows: Record<string, unknown>[];
  mapping: Record<string, string>;
  disabled: boolean;
  onMap: (field: string, header: string) => void;
};

export function ImportMapping({ fields, headers, rows, mapping, disabled, onMap }: MappingProps) {
  const [activeField, setActiveField] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const source = activeField === null ? undefined : mapping[activeField];
  const options = [{ value: "", label: "Pilih kolom sumber" }, ...headers];

  // Reveal only the matching column. Keep keyboard focus and vertical scroll on the field.
  function trace(field: string, header: string) {
    setActiveField(field);
    const region = scroller.current;
    const column = region?.querySelectorAll("th")[headers.indexOf(header)];
    if (!header || !region || !column) return;
    const bounds = region.getBoundingClientRect();
    const cell = column.getBoundingClientRect();
    if (cell.left < bounds.left || cell.right > bounds.right) {
      region.scrollLeft += cell.left - bounds.left - Math.max(0, (bounds.width - cell.width) / 2);
    }
  }

  return (
    <>
      <div className="mapping-grid import-mapping">
        {fields.map((field) => (
          <div key={field} className="mapping-row" data-traced={activeField === field || undefined}
            onFocus={() => trace(field, mapping[field])}
            onMouseEnter={() => { if (!disabled) setActiveField(field); }}>
            <Label className="mapping-field" htmlFor={`mapping-${field}`}>
              {field}
            </Label>
            <Select id={`mapping-${field}`} className="field-control" value={mapping[field] ?? ""}
              required disabled={disabled} options={options}
              onValueChange={(value) => { onMap(field, value); trace(field, value); }} />
          </div>
        ))}
      </div>
      <div ref={scroller} className="table-wrap mapping-preview" role="region" aria-label="Contoh data sumber" tabIndex={0}>
        <Table className="data-table">
          <TableHeader>
            <TableRow>
              {headers.map((header) => (
                <TableHead key={header} scope="col" data-traced={!!source && source === header || undefined}>{header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={index}>
                {headers.map((header) => (
                  <TableCell key={header} data-traced={!!source && source === header || undefined}>{String(row[header] ?? "—")}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
