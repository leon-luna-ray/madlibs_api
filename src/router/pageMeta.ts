import type { RouteMeta } from 'vue-router';

const SITE = 'https://weeklyblank.rayluna.app';

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    description?: string;
    noindex?: boolean;
  }
}

const find = (selector: string) => document.head.querySelector(selector);
const contentOf = (selector: string) => find(selector)?.getAttribute('content') ?? '';

// index.html holds the home page's values
const home = {
  title: document.title,
  description: contentOf('meta[name="description"]'),
  ogTitle: contentOf('meta[property="og:title"]'),
  ogDescription: contentOf('meta[property="og:description"]'),
};

function setTag(tag: 'meta' | 'link', key: string, name: string, attribute: string, value: string | null) {
  let element = find(`${tag}[${key}="${name}"]`);
  if (value === null) return element?.remove();
  if (!element) {
    element = document.createElement(tag);
    element.setAttribute(key, name);
    document.head.append(element);
  }
  element.setAttribute(attribute, value);
}

export function setPageMeta(path: string, { title, description, noindex }: RouteMeta) {
  const url = SITE + path.replace(/\/*$/, '/');
  document.title = title ? `${title} | The Weekly Blank` : home.title;
  setTag('meta', 'name', 'description', 'content', description ?? home.description);
  setTag('meta', 'property', 'og:title', 'content', title ?? home.ogTitle);
  setTag('meta', 'property', 'og:description', 'content', description ?? home.ogDescription);
  setTag('meta', 'property', 'og:url', 'content', url);
  setTag('link', 'rel', 'canonical', 'href', noindex ? null : url);
  setTag('meta', 'name', 'robots', 'content', noindex ? 'noindex' : null);
}
