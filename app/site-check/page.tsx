import type { Metadata } from 'next';
import { SiteHeader, SiteFooter } from '@/components/marketing/Brand';
import SiteCheck from '@/components/site-check/SiteCheck';

export const metadata: Metadata = { title: 'Site Check · MapKwetu', description: 'Screen an African site against mapped substations, transmission and power plants, plus sparse digital-infrastructure records and country water context. Get distances, sources and explicit unknowns.' };
export default function SiteCheckPage() { return <div className="kw-site"><SiteHeader /><main id="main"><SiteCheck /></main><SiteFooter /></div>; }
