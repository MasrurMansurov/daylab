"use client"

import { DownloadIcon, Trash2Icon } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { deleteMyAccount, exportMyData, exportMyEvents } from "@/app/actions/account"
import { clearOfflinePages } from "@/components/sw-register"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { localizePath } from "@/i18n"
import { useI18n } from "@/i18n/client"

export function AccountCard({ username }: { username: string }) {
  const { t, locale } = useI18n()
  const [exporting, startExport] = useTransition()
  const [deleting, startDelete] = useTransition()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState("")

  const save = (content: string, type: string, filename: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const a = Object.assign(document.createElement("a"), { href: url, download: filename })
    a.click()
    URL.revokeObjectURL(url)
    toast.success(t.account.exported)
  }

  const download = () =>
    startExport(async () => {
      const res = await exportMyData()
      if (!res.ok) return void toast.error(res.error)
      save(res.csv, "text/csv;charset=utf-8", res.filename)
    })

  // the open format (docs/export-format.md): every change to a check-in, for scripts and other apps
  const downloadJson = () =>
    startExport(async () => {
      const res = await exportMyEvents()
      if (!res.ok) return void toast.error(res.error)
      save(res.json, "application/json;charset=utf-8", res.filename)
    })

  const remove = () =>
    startDelete(async () => {
      const res = await deleteMyAccount(confirm)
      if (!res.ok) return void toast.error(res.error)
      await clearOfflinePages()
      window.location.assign(localizePath(locale, "/")) // full reload: drop all signed-in state

    })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.account.dataTitle}</CardTitle>
        <CardDescription>{t.account.dataSub}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="grid gap-2">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="w-fit" onClick={download} disabled={exporting}>
              <DownloadIcon /> {t.account.export}
            </Button>
            <Button variant="outline" className="w-fit" onClick={downloadJson} disabled={exporting}>
              <DownloadIcon /> {t.account.exportJson}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">{t.account.exportJsonHint}</p>
        </div>
        <Separator />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid gap-0.5">
            <span className="text-sm font-medium">{t.account.deleteTitle}</span>
            <span className="max-w-sm text-xs text-muted-foreground">{t.account.deleteSub}</span>
          </div>
          <Button variant="destructive" onClick={() => setOpen(true)}>
            <Trash2Icon /> {t.account.deleteButton}
          </Button>
        </div>
      </CardContent>

      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          if (!o) setConfirm("")
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.account.confirmTitle}</DialogTitle>
            <DialogDescription>{t.account.confirmText(username)}</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              remove()
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="confirm-username">{t.account.confirmLabel}</Label>
              <Input
                id="confirm-username"
                autoComplete="off"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={deleting || confirm.trim().toLowerCase() !== username}
              >
                {t.account.confirmButton}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
