"use client"

import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react"
import { useSyncExternalStore } from "react"

import { useI18n } from "@/i18n/client"

import { SIDEBAR_KEY } from "./sidebar-state"

const EVENT = "daylab:sidebar"
const read = () => document.documentElement.dataset.sidebar === "collapsed"
const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange)
  return () => window.removeEventListener(EVENT, onChange)
}

/**
 * Folds the sidebar to icons (1024px and up) and back. The width itself comes from
 * html[data-sidebar] (set before the first paint), not from React state.
 */
export function SidebarToggle() {
  const { t } = useI18n()
  const collapsed = useSyncExternalStore(subscribe, read, () => false)
  const toggle = () => {
    const next = !read()
    if (next) document.documentElement.dataset.sidebar = "collapsed"
    else delete document.documentElement.dataset.sidebar
    try {
      if (next) localStorage.setItem(SIDEBAR_KEY, "collapsed")
      else localStorage.removeItem(SIDEBAR_KEY)
    } catch {
      // private mode: folded for this page only
    }
    window.dispatchEvent(new Event(EVENT))
  }
  const label = collapsed ? t.nav.expand : t.nav.collapse
  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={!collapsed}
      aria-controls="sidebar"
      aria-label={label}
      title={label}
      className="flex h-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground max-lg:hidden wide:justify-start wide:px-2.5"
    >
      <PanelLeftCloseIcon className="size-[18px] collapsed:hidden" aria-hidden />
      <PanelLeftOpenIcon className="hidden size-[18px] collapsed:block" aria-hidden />
    </button>
  )
}
