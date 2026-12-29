'use client'

import { useRef, useState } from 'react'
import { exportBackup, importBackup } from '@/lib/backup'
import { Download, Upload, Check, AlertCircle } from 'lucide-react'

interface BackupControlsProps {
  showExport?: boolean
}

export default function BackupControls({ showExport = true }: BackupControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importStatus, setImportStatus] = useState<{ success: boolean; message: string } | null>(null)
  const [exportStatus, setExportStatus] = useState<{ success: boolean; message: string } | null>(null)

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const result = await importBackup(file)
    setImportStatus(result)
    e.target.value = ''
    if (result.success) window.setTimeout(() => window.location.reload(), 1200)
  }

  function handleExport() {
    setExportStatus(exportBackup())
  }

  return (
    <div className="flex flex-col gap-3">
      {showExport && (
        <>
          <button
            id="btn-export-backup"
            type="button"
            onClick={handleExport}
            className="flex items-center gap-3 w-full py-3.5 px-4 rounded-xl bg-fraco border border-tinta/15 text-tinta text-sm font-medium transition-colors active:bg-fraco"
          >
            <Download size={18} className="text-azul" />
            Exportar backup (.json)
          </button>
          {exportStatus && (
            <div role={exportStatus.success ? 'status' : 'alert'} className={'flex items-center gap-2 p-3 rounded-xl text-sm ' + (exportStatus.success ? 'bg-verde/10 text-verde border border-verde/20' : 'bg-rosa/10 text-rosa border border-rosa/20')}>
              {exportStatus.success ? <Check size={16} /> : <AlertCircle size={16} />}
              {exportStatus.message}
            </div>
          )}
        </>
      )}

      <button
        id="btn-import-backup"
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="flex items-center gap-3 w-full py-3.5 px-4 rounded-xl bg-fraco border border-tinta/15 text-tinta text-sm font-medium transition-colors active:bg-fraco"
      >
        <Upload size={18} className="text-verde" />
        Importar backup (.json)
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImport}
        className="hidden"
      />

      {importStatus && (
        <div
          role={importStatus.success ? 'status' : 'alert'}
          aria-live="polite"
          className={'flex items-center gap-2 p-3 rounded-xl text-sm ' + (importStatus.success ? 'bg-verde/10 text-verde border border-verde/20' : 'bg-rosa/10 text-rosa border border-rosa/20')}
        >
          {importStatus.success ? <Check size={16} /> : <AlertCircle size={16} />}
          {importStatus.message}
        </div>
      )}
    </div>
  )
}
