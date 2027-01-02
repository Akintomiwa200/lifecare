"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { Activity, ChevronLeft, ChevronRight, LayoutDashboard, Layers3, Settings2 } from "lucide-react";
import { HospitalMark } from "./hospital-mark";

const photoEvent = "lifecare-profile-photo";
const subscribePhoto = (callback: () => void) => {
  window.addEventListener(photoEvent, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(photoEvent, callback); window.removeEventListener("storage", callback); };
};
const noPhoto = () => "";
function readPhoto(userId: string) {
  try { return window.localStorage.getItem(`lifecare-profile-photo:${userId}`) ?? ""; } catch { return ""; }
}

const RAIL_ITEM =
  "grid size-[38px] cursor-pointer place-items-center rounded-xl text-theme-body hover:bg-[color-mix(in_srgb,var(--theme-primary)_22%,var(--theme-surface))] hover:text-theme-ink";
const RAIL_SELECTED =
  "grid size-[38px] cursor-pointer place-items-center rounded-xl bg-[color-mix(in_srgb,var(--theme-primary)_22%,var(--theme-surface))] text-theme-ink";

export function SidebarAvatar({ name, userId, orb = false, className }: { name: string; userId: string; orb?: boolean; className?: string }) {
  const photo = useSyncExternalStore(subscribePhoto, () => readPhoto(userId), noPhoto);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "L";
  const base = orb
    ? "relative grid aspect-square place-items-center overflow-hidden rounded-full bg-[radial-gradient(ellipse_at_34%_20%,#f8bce9_0%,transparent_36%),linear-gradient(165deg,#ae8bf0_4%,#e98fc6_32%,#62aeea_65%,#65d3d3_88%,#ad9bf0_100%)] font-[750] tracking-[-0.04em] text-[#24213d] shadow-[inset_0_2px_5px_#ffffff80,0_3px_8px_#7968b633]"
    : "relative grid aspect-square h-[38px] w-[38px] flex-none place-items-center overflow-hidden rounded-full border-2 border-theme-surface bg-[linear-gradient(145deg,var(--theme-accent-soft),var(--theme-primary))] text-[0.8rem] font-[750] tracking-[-0.04em] text-theme-ink shadow-[0_2px_7px_color-mix(in_srgb,var(--theme-ink)_15%,transparent)]";
  const sizing = className ?? (orb ? "w-[38px] text-[0.8rem]" : "");
  return <span className={`${base} ${sizing}`} aria-label={`${name} profile`}>{photo ? <Image src={photo} alt="" fill sizes="38px" unoptimized className="object-cover" /> : initials}</span>;
}

export function SidebarRail({ hospitalName, compact, onToggle, onModules, pathname }: {
  hospitalName: string; compact: boolean; onToggle: () => void; onModules: () => void; pathname: string;
}) {
  return (
    <div className="relative flex w-[60px] flex-none flex-col items-center gap-[9px] bg-[color-mix(in_srgb,var(--theme-primary)_10%,var(--theme-surface))] px-2 py-[18px] max-[1023px]:hidden">
      <Link href="/dashboard" className="inline-flex" title={hospitalName} aria-label={hospitalName}><HospitalMark className="size-9" /></Link>
      <button type="button" className="absolute right-[-10px] top-[29px] z-[2] grid size-[21px] cursor-pointer place-items-center rounded-full border border-theme-border-strong bg-theme-surface text-theme-body" onClick={onToggle} aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} title={compact ? "Expand sidebar" : "Collapse sidebar"}>
        {compact ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
      </button>
      <span className="mt-[21px] text-[0.58rem] font-bold uppercase tracking-[0.08em] text-theme-muted">Main</span>
      <Link href="/dashboard" className={pathname === "/dashboard" ? RAIL_SELECTED : RAIL_ITEM} title="Dashboard" aria-label="Dashboard"><LayoutDashboard size={19} /></Link>
      <button type="button" className={RAIL_ITEM} onClick={onModules} title="Hospital modules" aria-label="Hospital modules"><Layers3 size={19} /></button>
      <Link href="/dashboard/account" className={pathname === "/dashboard/account" ? RAIL_SELECTED : RAIL_ITEM} title="Account settings" aria-label="Account settings"><Settings2 size={19} /></Link>
      <span className="mt-auto text-theme-muted" aria-hidden="true"><Activity size={17} /></span>
    </div>
  );
}

export function SidebarProfile({ name, email, userId }: { name: string; email: string; userId: string }) {
  const [photoMessage, setPhotoMessage] = useState("");
  function updatePhoto(file: File | undefined) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 1024 * 1024) {
      setPhotoMessage("Choose a JPG, PNG, or WebP under 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (typeof reader.result !== "string") return;
        window.localStorage.setItem(`lifecare-profile-photo:${userId}`, reader.result);
        window.dispatchEvent(new Event(photoEvent));
        setPhotoMessage("Photo saved on this browser.");
      } catch { setPhotoMessage("Could not save the photo in this browser."); }
    };
    reader.onerror = () => setPhotoMessage("Could not read the photo.");
    reader.readAsDataURL(file);
  }
  return (
    <div className="mt-auto shrink-0 px-2.5 pb-3 pt-12">
      <div className="@container relative flex aspect-[1.18] flex-col rounded-2xl border border-theme-surface/90 bg-[linear-gradient(145deg,color-mix(in_srgb,var(--theme-surface)_88%,transparent),color-mix(in_srgb,var(--theme-primary)_18%,var(--theme-surface-tint)))] p-[10%_9%_8%] shadow-[inset_0_1px_0_color-mix(in_srgb,var(--theme-surface)_90%,transparent),0_8px_24px_-12px_color-mix(in_srgb,var(--theme-ink)_35%,transparent)] backdrop-blur-lg">
        <label className="absolute right-[9cqw] top-[-15cqw] inline-flex cursor-pointer rounded-full focus-within:outline-2 focus-within:outline-offset-[3px] focus-within:outline-theme-primary-hover" title="Change profile photo">
          <SidebarAvatar name={name} userId={userId} orb className="h-auto w-[34cqw] text-[11cqw]" />
          <input type="file" className="absolute size-px opacity-0" accept="image/jpeg,image/png,image/webp" aria-label="Change profile photo" onChange={(e) => { updatePhoto(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <div className="min-w-0"><strong className="block max-w-[65%] overflow-hidden text-ellipsis whitespace-nowrap text-[clamp(1rem,10cqw,1.6rem)] font-bold leading-[1.2] text-theme-ink" title={name}>{name}</strong><span className="mt-[4cqw] block overflow-hidden text-ellipsis whitespace-nowrap text-[clamp(0.7rem,5.5cqw,0.95rem)] leading-[1.4] text-theme-muted" title={email}>{email}</span></div>
        {photoMessage && <p className="mt-[7px] text-[0.68rem] text-theme-body" role="status">{photoMessage}</p>}
        <Link href="/dashboard/account" className="mt-auto inline-flex items-center self-start rounded-full bg-theme-surface px-[1em] py-[0.55em] text-[clamp(0.7rem,6cqw,1rem)] font-[650] text-theme-ink hover:bg-theme-surface-tint">Account settings</Link>
      </div>
    </div>
  );
}
