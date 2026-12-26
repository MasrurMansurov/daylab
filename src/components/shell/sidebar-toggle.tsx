"use client"

import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react"
import { useSyncExternalStore } from "react"

import { RailTip } from "@/components/shell/rail-tooltip"
import { useI18n } from "@/i18n/client"

import { SIDEBAR_KEY } from "./sidebar-state"

const EVENT = "daylab:sidebar"
const read = () => document.documentElement.dataset.sidebar === "collapsed"
const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange)
  return () => window.removeEventListener(EVENT, onChange)
}

/**
 * Folds the sidebar to icons (1024px and up) and back: a row like the others, "Collapse" next to
 * the icon in the open sidebar, the icon alone with the rail's tooltip ("Expand the sidebar") when
 * folded. The width itself comes from html[data-sidebar] (set before the first paint), not from
 * React state.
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
  // the name says what it does ("Collapse the sidebar") and contains the visible "Collapse" (WCAG 2.5.3)
  const label = collapsed ? t.nav.expand : t.nav.collapse
  return (
    <RailTip
      label={label}
      render={
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-controls="sidebar"
          aria-label={label}
          className="flex h-9 items-center justify-center gap-2.5 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground max-lg:hidden wide:justify-start wide:px-2.5"
        />
      }
    >
      <PanelLeftCloseIcon className="size-[18px] shrink-0 collapsed:hidden" strokeWidth={1.75} aria-hidden />
      <PanelLeftOpenIcon className="hidden size-[18px] shrink-0 collapsed:block" strokeWidth={1.75} aria-hidden />
      <span className="sr-only wide:not-sr-only">{t.nav.collapseShort}</span>
    </RailTip>
  )
}
