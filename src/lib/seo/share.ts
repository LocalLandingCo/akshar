import type { ShareLink, ShareNetwork } from '../theme/contract';

// Outbound "share this" links (proposal 0003 §7.2, decision P3). Built
// here, in the core, so no theme ever constructs a URL (contract rule 2).
// Plain links: no SDK, no embed, no request to any of these services until
// a reader actually clicks one, and no tracking parameters (spec.md §14,
// §16). Order is the order a theme should show them in: WhatsApp first,
// because that is how this project's readers share (spec.md personas).

export const SHARE_NETWORKS: readonly ShareNetwork[] = ['whatsapp', 'facebook', 'x', 'email'];

const LABELS: Record<ShareNetwork, string> = {
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  x: 'X',
  email: 'Email',
};

export function shareLinks(
  title: string,
  canonicalUrl: string,
  networks: readonly ShareNetwork[] = SHARE_NETWORKS,
): ShareLink[] {
  const url = encodeURIComponent(canonicalUrl);
  const text = encodeURIComponent(title);
  const hrefs: Record<ShareNetwork, string> = {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title} ${canonicalUrl}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    x: `https://x.com/intent/post?text=${text}&url=${url}`,
    email: `mailto:?subject=${text}&body=${url}`,
  };
  return networks.map((network) => ({ network, label: LABELS[network], href: hrefs[network] }));
}
