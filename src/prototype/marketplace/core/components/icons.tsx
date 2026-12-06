"use client";

/**
 * v3 icon set (2026-12-02): Phosphor, regular weight (a 1.5px line at 24px), in place of Lucide.
 * Lucide is the default set in most generated apps and reads heavier (2px). Phosphor's softer joins and finer
 * line suit the calm-workbench direction. This file keeps the names the screens already use, so swapping the
 * set touches no component logic. Every icon also gets `pmi pmi-<name>` classes for CSS hooks.
 */
import type { ComponentType, CSSProperties, SVGProps } from "react";
import type { Icon as PhosphorIcon, IconWeight } from "@phosphor-icons/react";
import {
  Archive as PArchive,
  Armchair as PArmchair,
  ArrowCounterClockwise,
  ArrowDown as PArrowDown,
  ArrowLeft as PArrowLeft,
  ArrowRight as PArrowRight,
  ArrowSquareOut,
  ArrowUp as PArrowUp,
  ArrowsDownUp,
  ArrowUUpLeft,
  ArrowsClockwise,
  ArrowsOut,
  Bell as PBell,
  CalendarDots,
  Camera as PCamera,
  CaretDown,
  CaretLeft,
  CaretRight,
  ChartBar,
  ChartLine,
  ChatCenteredText,
  Check as PCheck,
  CheckCircle,
  Clock as PClock,
  Coins as PCoins,
  Wallet as PWallet,
  TreeStructure as PTreeStructure,
  Copy,
  Couch,
  Cube,
  CursorClick,
  DeviceMobile,
  DotsThree,
  DownloadSimple,
  Eye as PEye,
  EyeSlash,
  FileArrowUp,
  FileXls,
  FilmSlate,
  Folder,
  FolderSimplePlus,
  Gauge as PGauge,
  GearSix,
  GitDiff,
  HardDrive as PHardDrive,
  House as PHouse,
  ImageSquare,
  Images as PImages,
  Info as PInfo,
  Key,
  Keyboard as PKeyboard,
  Layout,
  Lightning,
  LinkSimple,
  List,
  Lock as PLock,
  MagicWand,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Medal,
  Minus as PMinus,
  Monitor as PMonitor,
  Package,
  PaintBrush,
  Palette as PPalette,
  PaperPlaneRight,
  PencilSimple,
  PencilSimpleLine,
  Play as PPlay,
  Plus as PPlus,
  Presentation as PPresentation,
  Question,
  RocketLaunch,
  SealCheck,
  ShieldCheck as PShieldCheck,
  ShoppingBag as PShoppingBag,
  SidebarSimple,
  SlidersHorizontal as PSlidersHorizontal,
  Sparkle,
  SquaresFour,
  Star as PStar,
  Storefront,
  Swap,
  TShirt,
  Tag as PTag,
  TextT,
  ThumbsDown as PThumbsDown,
  ThumbsUp as PThumbsUp,
  Trash,
  TrendDown,
  TrendUp,
  UploadSimple,
  Users as PUsers,
  VideoCamera,
  Warning,
  WarningCircle,
  X as PX,
} from "@phosphor-icons/react";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  size?: number | string;
  /** Kept for call sites written for Lucide: 2 or more draws the bold weight. */
  strokeWidth?: number | string;
  className?: string;
  style?: CSSProperties;
};
export type LucideIcon = ComponentType<IconProps>;

function make(P: PhosphorIcon, name: string, base: IconWeight = "regular"): LucideIcon {
  function I({ size = 24, strokeWidth, className, ...rest }: IconProps) {
    const sw = strokeWidth === undefined ? undefined : Number(strokeWidth);
    // A star marked full, or a play mark, is solid; an explicit heavy stroke (e.g. a checkbox tick) is bold
    const weight: IconWeight = className?.includes("is-full") ? "fill" : sw !== undefined && sw >= 2 ? "bold" : base;
    return <P size={size} weight={weight} className={["pmi", `pmi-${name}`, className].filter(Boolean).join(" ")} {...(rest as object)} />;
  }
  I.displayName = `Icon(${name})`;
  return I;
}

export const Archive = make(PArchive, "archive");
export const Armchair = make(PArmchair, "armchair");
export const ArrowDown = make(PArrowDown, "arrow-down");
export const ArrowLeft = make(PArrowLeft, "arrow-left");
export const ArrowRight = make(PArrowRight, "arrow-right");
export const ArrowUp = make(PArrowUp, "arrow-up");
export const ArrowUpDown = make(ArrowsDownUp, "arrow-up-down");
export const Award = make(Medal, "award");
export const BadgeCheck = make(SealCheck, "badge-check");
export const BarChart3 = make(ChartBar, "bar-chart");
export const Bell = make(PBell, "bell");
export const Brush = make(PaintBrush, "brush");
export const CalendarClock = make(CalendarDots, "calendar");
export const Camera = make(PCamera, "camera");
export const Check = make(PCheck, "check", "bold");
export const ChevronDown = make(CaretDown, "chevron-down");
export const ChevronLeft = make(CaretLeft, "chevron-left");
export const ChevronRight = make(CaretRight, "chevron-right");
export const CircleAlert = make(WarningCircle, "circle-alert");
export const CircleCheck = make(CheckCircle, "circle-check");
export const CircleHelp = make(Question, "circle-help");
export const Clapperboard = make(FilmSlate, "clapperboard");
export const Clock = make(PClock, "clock");
export const Coins = make(PCoins, "coins");
export const Wallet = make(PWallet, "wallet");
export const Workflow = make(PTreeStructure, "workflow");
export const CopyPlus = make(Copy, "copy-plus");
export const Download = make(DownloadSimple, "download");
export const ExternalLink = make(ArrowSquareOut, "external-link");
export const Eye = make(PEye, "eye");
export const EyeOff = make(EyeSlash, "eye-off");
export const FileSpreadsheet = make(FileXls, "file-spreadsheet");
export const FileUp = make(FileArrowUp, "file-up");
export const FolderClosed = make(Folder, "folder");
export const FolderUp = make(FolderSimplePlus, "folder-up");
export const Gauge = make(PGauge, "gauge");
/**
 * Pro touch (2026-12-06): a cut gem in line style, drawn here because Phosphor's "Diamond" is a plain rhombus that
 * read as a shape, not a jewel. Same 1.5px line at 24px, round joins and currentColor as the Phosphor set.
 */
export function Gem({ size = 24, strokeWidth, className, ...rest }: IconProps) {
  const sw = strokeWidth === undefined ? 1.5 : Math.max(1.5, Number(strokeWidth));
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={["pmi", "pmi-gem", className].filter(Boolean).join(" ")}
      {...rest}
    >
      <path d="M6.5 4h11l3.5 5-9 11L3 9z" />
      <path d="M3 9h18" />
      <path d="M10.5 4 8.5 9l3.5 11 3.5-11-2-5" />
    </svg>
  );
}
export const GitCompareArrows = make(GitDiff, "compare");
export const HardDrive = make(PHardDrive, "hard-drive");
export const House = make(PHouse, "house");
export const ImagePlus = make(ImageSquare, "image-plus");
export const ImageUp = make(UploadSimple, "image-up");
export const Images = make(PImages, "images");
export const Info = make(PInfo, "info");
export const KeyRound = make(Key, "key");
export const Keyboard = make(PKeyboard, "keyboard");
export const LayoutPanelTop = make(Layout, "layout-panel-top");
export const LayoutTemplate = make(SquaresFour, "layout-template");
export const LineChart = make(ChartLine, "line-chart");
export const Link2 = make(LinkSimple, "link");
export const Lock = make(PLock, "lock");
export const Maximize2 = make(ArrowsOut, "maximize");
export const Menu = make(List, "menu");
export const MessageSquare = make(ChatCenteredText, "message");
export const Minus = make(PMinus, "minus", "bold");
export const Monitor = make(PMonitor, "monitor");
export const MoreHorizontal = make(DotsThree, "more", "bold");
export const MousePointerClick = make(CursorClick, "pointer-click");
export const PackagePlus = make(Package, "package-plus");
export const PackageSearch = make(Package, "package-search");
export const Palette = make(PPalette, "palette");
export const PanelLeftClose = make(SidebarSimple, "panel-left-close");
export const PanelLeftOpen = make(SidebarSimple, "panel-left-open");
export const PanelsTopLeft = make(Layout, "panels");
export const Pencil = make(PencilSimple, "pencil");
export const PencilLine = make(PencilSimpleLine, "pencil-line");
export const Play = make(PPlay, "play", "fill");
export const Plus = make(PPlus, "plus");
export const Presentation = make(PPresentation, "presentation");
export const RefreshCw = make(ArrowsClockwise, "refresh");
export const Replace = make(Swap, "replace");
export const Rocket = make(RocketLaunch, "rocket");
export const Rotate3d = make(Cube, "rotate-3d");
export const RotateCcw = make(ArrowCounterClockwise, "rotate-ccw");
export const Search = make(MagnifyingGlass, "search");
export const Send = make(PaperPlaneRight, "send");
export const Settings = make(GearSix, "settings");
export const ShieldCheck = make(PShieldCheck, "shield-check");
export const Shirt = make(TShirt, "shirt");
export const ShoppingBag = make(PShoppingBag, "shopping-bag");
export const SlidersHorizontal = make(PSlidersHorizontal, "sliders");
export const Smartphone = make(DeviceMobile, "smartphone");
export const Sofa = make(Couch, "sofa");
export const Sparkles = make(Sparkle, "sparkles");
export const Star = make(PStar, "star");
export const Store = make(Storefront, "store");
export const Tag = make(PTag, "tag");
export const ThumbsDown = make(PThumbsDown, "thumbs-down");
export const ThumbsUp = make(PThumbsUp, "thumbs-up");
export const Trash2 = make(Trash, "trash");
export const TrendingDown = make(TrendDown, "trending-down");
export const TrendingUp = make(TrendUp, "trending-up");
export const TriangleAlert = make(Warning, "triangle-alert");
export const Type = make(TextT, "type");
export const Undo2 = make(ArrowUUpLeft, "undo");
export const Upload = make(UploadSimple, "upload");
export const Users = make(PUsers, "users");
export const Video = make(VideoCamera, "video");
export const WandSparkles = make(MagicWand, "wand");
export const X = make(PX, "x");
export const Zap = make(Lightning, "zap");
export const ZoomIn = make(MagnifyingGlassPlus, "zoom-in");
export const ZoomOut = make(MagnifyingGlassMinus, "zoom-out");
