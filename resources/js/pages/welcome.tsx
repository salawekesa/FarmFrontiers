// Welcome.tsx
import { dashboard, login, register } from '@/routes';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import MapPreview from '@/pages/MapPreview/MapPreview';

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    return (
        <>
            <Head title="Farm Navigators 🌱">
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link
                    href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600"
                    rel="stylesheet"
                />
                {/* Leaflet CSS if you use MapPreview's Leaflet mode */}
                <link
                    rel="stylesheet"
                    href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
                />
            </Head>

            <div className="relative min-h-screen overflow-hidden bg-[#F7FBF6] dark:bg-[#06110b] text-[#0f1720] dark:text-[#e6efe9]">
                {/* Animated gradient background + floating accents */}
                <div
                    aria-hidden
                    className="absolute inset-0 -z-10 animate-gradient-slow"
                    style={{
                        background:
                            'linear-gradient(120deg, rgba(234,247,237,1) 0%, rgba(233,255,231,1) 30%, rgba(209,245,227,1) 60%, rgba(235,250,244,1) 100%)',
                        mixBlendMode: 'overlay'
                    }}
                />
                <svg
                    className="pointer-events-none absolute right-0 top-0 -z-20 h-[60vh] w-[60vw] opacity-30"
                    viewBox="0 0 800 600"
                    preserveAspectRatio="none"
                >
                    <defs>
                        <linearGradient id="g1" x1="0" x2="1">
                            <stop offset="0" stopColor="#CFF7D6" />
                            <stop offset="1" stopColor="#86E3A7" />
                        </linearGradient>
                    </defs>
                    <path
                        d="M0,400 C150,300 300,500 500,420 C700,340 800,500 800,500 L800,600 L0,600 Z"
                        fill="url(#g1)"
                        opacity="0.18"
                    />
                </svg>

                {/* subtle floating leaf elements */}
                <div className="pointer-events-none absolute left-6 top-20 hidden sm:block">
                    <motion.div
                        initial={{ y: 0, opacity: 0.7 }}
                        animate={{ y: [0, -12, 0] }}
                        transition={{ duration: 6, repeat: Infinity }}
                        className="opacity-80"
                    >
                        <svg width="72" height="72" viewBox="0 0 24 24" fill="none">
                            <path d="M2 12c6-4 12-6 20-8" stroke="#2F855A" strokeWidth="1.5" strokeLinecap="round"/>
                            <path d="M4 16c6-4 10-6 16-8" stroke="#68D391" strokeWidth="1.2" strokeLinecap="round"/>
                        </svg>
                    </motion.div>
                </div>

                <div className="relative z-10 mx-auto max-w-7xl px-6">
                    {/* Header */}
                    <header className="flex items-center justify-between py-6">
                        <div className="flex items-center gap-3">
                            <div className="rounded-full bg-gradient-to-br from-green-500 to-emerald-400 p-2 shadow-md">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                                    <path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8L12 2Z" fill="white"/>
                                </svg>
                            </div>
                            <h1 className="text-lg font-semibold">Farm Navigators</h1>
                        </div>

                        <nav className="flex items-center gap-3">
                            {auth.user ? (
                                <Link
                                    href={dashboard()}
                                    className="rounded-md border border-transparent bg-white/40 px-4 py-2 text-sm backdrop-blur-sm hover:bg-white/60 dark:bg-white/6"
                                >
                                    Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link href={login()} className="text-sm px-3 py-2">
                                        Log in
                                    </Link>
                                    <Link
                                        href={register()}
                                        className="rounded-md border border-[#d1e9d6] bg-white px-4 py-2 text-sm hover:shadow-md dark:border-[#173a25] dark:bg-[#052014]"
                                    >
                                        Register
                                    </Link>
                                </>
                            )}
                        </nav>
                    </header>

                    {/* Hero */}
                    <main className="grid gap-10 lg:grid-cols-2 lg:items-center py-16">
                        <motion.section
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.7 }}
                        >
                            <h2 className="text-4xl font-extrabold leading-tight sm:text-5xl">
                                Map your land. Grow smarter. Harvest the future.
                            </h2>

                            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#475159] dark:text-[#bcd9c7]">
                                Farm Navigators 🌱 is a stunning agricultural platform for Kenyan farmers:
                                map your title deed, visualize boundaries, simulate crops with AI-powered
                                recommendations and use NASA satellite data for precision planning.
                            </p>

                            {/* Feature bullets (marketing copy you provided) */}
                            <div className="mt-6 grid gap-3 sm:grid-cols-2">
                                <div className="flex items-start gap-3">
                                    <div className="rounded-md bg-emerald-100 p-2">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                            <path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8L12 2Z" fill="#047857"/>
                                        </svg>
                                    </div>
                                    <div>
                                        <div className="font-medium">Beautiful Agricultural Design</div>
                                        <div className="text-sm text-[#475159] dark:text-[#cde6d0]">
                                            Earth tones, vibrant greens, farm gradients & custom animations.
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="rounded-md bg-emerald-100 p-2">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                            <path d="M3 11c0-4 4-7 9-7s9 3 9 7-4 7-9 7-9-3-9-7z" fill="#047857"/>
                                        </svg>
                                    </div>
                                    <div>
                                        <div className="font-medium">Smart Farm Mapping</div>
                                        <div className="text-sm text-[#475159] dark:text-[#cde6d0]">
                                            Title deed input + interactive boundary visualization (GeoJSON).
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="rounded-md bg-emerald-100 p-2">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                            <path d="M12 2v10l6 4" stroke="#047857" strokeWidth="1.2" strokeLinecap="round"/>
                                        </svg>
                                    </div>
                                    <div>
                                        <div className="font-medium">Crop Simulation</div>
                                        <div className="text-sm text-[#475159] dark:text-[#cde6d0]">
                                            Plant, track & optimize crops with AI-powered recommendations.
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="rounded-md bg-emerald-100 p-2">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                            <path d="M3 12h18M3 6h18M3 18h18" stroke="#047857" strokeWidth="1.2" strokeLinecap="round"/>
                                        </svg>
                                    </div>
                                    <div>
                                        <div className="font-medium">Weather Intelligence</div>
                                        <div className="text-sm text-[#475159] dark:text-[#cde6d0]">
                                            NASA satellite datasets integrated for precision agriculture.
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8 flex flex-wrap gap-4">
                                <Link
                                    href={register()}
                                    className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow hover:bg-emerald-700 transition"
                                >
                                    Get started
                                </Link>
                                <Link
                                    href="#demo-map"
                                    className="inline-flex items-center gap-2 rounded-full border border-emerald-600 px-6 py-3 text-sm font-medium text-emerald-600 hover:bg-emerald-50 transition"
                                >
                                    Preview mapping
                                </Link>
                            </div>
                        </motion.section>

                        {/* Map / Visual preview */}
                        <motion.aside
                            id="demo-map"
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8 }}
                            className="rounded-2xl border border-gray-100 bg-white p-4 shadow-md dark:border-[#12331f] dark:bg-[#052014]"
                        >
                            <div className="mb-3 flex items-center justify-between">
                                <div>
                                    <div className="text-sm font-medium">Smart Farm Mapping</div>
                                    <div className="text-xs text-[#6b7280] dark:text-[#9cd6b3]">
                                        Enter title deed to auto-suggest boundaries (demo preview)
                                    </div>
                                </div>
                                <div className="text-xs text-[#6b7280] dark:text-[#9cd6b3]">Demo</div>
                            </div>

                            {/* Map preview component (Leaflet-ready stub) */}
                            <MapPreview />
                        </motion.aside>
                    </main>

                    {/* Features / CTA band */}
                    <section className="mb-10 rounded-2xl bg-gradient-to-r from-white to-green-50 p-8 shadow-inner dark:from-[#052014] dark:to-[#072315]">
                        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                            <div>
                                <div className="text-lg font-semibold">Mobile-Ready & Field-Tested</div>
                                <div className="mt-1 text-sm text-[#475159] dark:text-[#bcd9c7]">
                                    Fully responsive, built as a PWA-ready React frontend designed to connect to a Laravel & Supabase backend.
                                </div>
                            </div>
                            <div className="mt-4 flex gap-3 lg:mt-0">
                                <Link
                                    href={register()}
                                    className="rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                                >
                                    Start your farm
                                </Link>
                                <Link
                                    href="#features"
                                    className="rounded-full border border-emerald-600 px-5 py-3 text-sm font-medium text-emerald-600 hover:bg-emerald-50 transition"
                                >
                                    Learn more
                                </Link>
                            </div>
                        </div>
                    </section>

                    {/* Footer */}
                    <footer className="py-8 text-center text-sm text-[#475159] dark:text-[#a7d8b6]">
                        © {new Date().getFullYear()} Farm Navigators 🌱 · Built with Laravel + React · Designed for Kenyan farmers
                    </footer>
                </div>
            </div>

            {/* Tailwind / CSS utilities for gradient animation (use in global css or tailwind) */}
            <style>{`
                @keyframes gradient-slow {
                    0% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                    100% { background-position: 0% 50%; }
                }
                .animate-gradient-slow {
                    background-size: 200% 200%;
                    animation: gradient-slow 18s ease infinite;
                }
            `}</style>
        </>
    );
}
