import {
  AtSign,
  Bookmark,
  Camera,
  Code2,
  ExternalLink,
  Facebook,
  Gamepad2,
  Github,
  Globe,
  Headphones,
  Instagram,
  Layers,
  Link2,
  Linkedin,
  MessageCircle,
  Music2,
  Phone,
  Send,
  ShoppingBag,
  Sparkles,
  Tv,
  Video,
  Youtube,
} from 'lucide-react';

const ICON_MAP = {
  Instagram,
  Music2,
  Youtube,
  MessageCircle,
  Facebook,
  AtSign,
  Github,
  Send,
  Phone,
  Headphones,
  Tv,
  Bookmark,
  Linkedin,
  Globe,
  Link2,
  Layers,
  Gamepad2,
  Code2,
  Camera,
  Video,
  ShoppingBag,
  Sparkles,
  ExternalLink,
};

export type AvailableIconName = keyof typeof ICON_MAP;

export const AVAILABLE_ICON_NAMES = Object.keys(ICON_MAP) as AvailableIconName[];

export function PlatformIcon({
  name,
  className = 'w-5 h-5',
}: {
  name?: string;
  className?: string;
}) {
  const IconComp =
    (name && ICON_MAP[name as AvailableIconName]) || Link2;
  return <IconComp className={className} aria-hidden="true" />;
}
