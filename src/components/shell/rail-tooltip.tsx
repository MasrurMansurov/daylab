"use client"

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"

import { TooltipContent } from "@/components/ui/tooltip"

/**
 * One tooltip for every icon of the rail and the folded sidebar (the sections, Settings, Sign in…):
 * the name beside the icon, on hover and on keyboard focus. One root with detached triggers instead
 * of one per item — less to hydrate on every page. Phones and the open sidebar never show it.
 */
export const railTip = TooltipPrimitive.createHandle<string>()

export function RailTooltip() {
  return (
    <TooltipPrimitive.Root handle={railTip}>
      {({ payload }) => (
        <TooltipContent side="right" className="max-md:hidden wide:hidden">
          {payload}
        </TooltipContent>
      )}
    </TooltipPrimitive.Root>
  )
}

/** A trigger of the rail's tooltip: renders its child (a link) and names it in the tooltip. */
export function RailTip({ label, render, children }: { label: string; render: TooltipPrimitive.Trigger.Props["render"]; children: React.ReactNode }) {
  return (
    <TooltipPrimitive.Trigger handle={railTip} payload={label} render={render}>
      {children}
    </TooltipPrimitive.Trigger>
  )
}
