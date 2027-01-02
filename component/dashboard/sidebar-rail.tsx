"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { Activity, ChevronLeft, ChevronRight, LayoutDashboard, Layers3, Settings2 } from "lucide-react";
import styles from "./sidebar.module.css";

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

export function SidebarAvatar({ name, userId, orb = false }: { name: string; userId: string; orb?: boolean }) {
  const photo = useSyncExternalStore(subscribePhoto, () => readPhoto(userId), noPhoto);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "L";
  return <span className={orb ? styles.orb : styles.avatar} aria-label={`${name} profile`}>{photo ? <Image src={photo} alt="" fill sizes="38px" unoptimized /> : initials}</span>;
}

export function SidebarRail({ name, userId, compact, onToggle, onModules, pathname }: {
  name: string; userId: string; compact: boolean; onToggle: () => void; onModules: () => void; pathname: string;
}) {
  return (
    <div className={styles.rail}>
      <Link href="/dashboard/account" className={styles.railAvatar} title="Account settings"><SidebarAvatar name={name} userId={userId} /></Link>
      <button type="button" className={styles.toggle} onClick={onToggle} aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} title={compact ? "Expand sidebar" : "Collapse sidebar"}>
        {compact ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
      </button>
      <span className={styles.railLabel}>Main</span>
      <Link href="/dashboard" className={pathname === "/dashboard" ? styles.selected : styles.railItem} title="Dashboard" aria-label="Dashboard"><LayoutDashboard size={19} /></Link>
      <button type="button" className={styles.railItem} onClick={onModules} title="Hospital modules" aria-label="Hospital modules"><Layers3 size={19} /></button>
      <Link href="/dashboard/account" className={pathname === "/dashboard/account" ? styles.selected : styles.railItem} title="Account settings" aria-label="Account settings"><Settings2 size={19} /></Link>
      <span className={styles.railMark} aria-hidden="true"><Activity size={17} /></span>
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
    <div className={styles.profile}>
      <label className={styles.photoPicker} title="Change profile photo">
        <SidebarAvatar name={name} userId={userId} orb />
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Change profile photo" onChange={(e) => { updatePhoto(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <div className={styles.profileText}><strong title={name}>{name}</strong><span title={email}>{email}</span></div>
      <Link href="/dashboard/account" className={styles.accountButton}>Account settings</Link>
      {photoMessage && <p className={styles.photoMessage} role="status">{photoMessage}</p>}
    </div>
  );
}
