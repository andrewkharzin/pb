import {
  BookOpen,
  Bot,
  Flame,
  GitBranch,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { UserAchievement } from "@/lib/demo/users";

export const achievementIcons: Record<UserAchievement["icon"], LucideIcon> = {
  flame: Flame,
  git: GitBranch,
  bot: Bot,
  star: Star,
  shield: ShieldCheck,
  trophy: Trophy,
  sparkles: Sparkles,
  layers: Layers,
  target: Target,
  zap: Zap,
  book: BookOpen,
  users: Users,
};
