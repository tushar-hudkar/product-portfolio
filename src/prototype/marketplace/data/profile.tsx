"use client";

import { createContext, useContext } from "react";
import { catalogueGaps, projects, user, workspace } from "./sample";

/** Who is signed in and which brand the workspace belongs to. Defaults to the sample data (Flow A); Flow B provides its own. */
type Profile = {
  user: typeof user;
  workspace: typeof workspace;
  gaps?: typeof catalogueGaps;
  projects?: typeof projects;
  /** Renames project status labels (Flow B calls Pro-Touch work "With designers"). */
  statusLabels?: Partial<Record<(typeof projects)[number]["status"], string>>;
};

const ProfileContext = createContext<Profile>({ user, workspace });

export const ProfileProvider = ProfileContext.Provider;
export const useProfile = () => useContext(ProfileContext);
