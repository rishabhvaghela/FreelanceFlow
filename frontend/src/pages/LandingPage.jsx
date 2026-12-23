
import { useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    ArrowUpRight,
    Layers3,
    Menu,
    X,
    Clock3,
    Users2,
    ReceiptText,
    Check,
    MoveUpRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Grainient from "../components/Grainient";

/* ─────────────────────────────────────
   NAVIGATION
───────────────────────────────────── */

function Navigation() {
    const { isAuthenticated } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <nav className="absolute left-0 top-0 z-50 w-full px-5 sm:px-8 lg:px-14">
            <div className="mx-auto flex h-[82px] max-w-[1500px] items-center justify-between border-b border-white/20">
                <Link to="/" className="group flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center bg-white text-black transition-transform duration-300 group-hover:rotate-[-8deg]">
                        <Layers3 size={19} strokeWidth={2.2} />
                    </div>
                    <span className="text-[19px] font-semibold tracking-[-0.8px] text-white">
                        Freelance<span className="text-[#9fd8ff]">Flow</span>
                    </span>
                </Link>

                <div className="hidden items-center gap-9 md:flex">
                    <a href="#product" className="text-[13px] font-medium text-white/85 transition hover:text-[#9fd8ff]">
                        Product
                    </a>
                    <a href="#workflow" className="text-[13px] font-medium text-white/85 transition hover:text-[#9fd8ff]">
                        How it works
                    </a>
                    <a href="#features" className="text-[13px] font-medium text-white/85 transition hover:text-[#9fd8ff]">
                        Features
                    </a>
                </div>

                <div className="hidden items-center gap-6 md:flex">
                    {isAuthenticated ? (
                        <Link to="/dashboard" className="flex items-center gap-2 text-[13px] font-medium text-white transition hover:text-[#9fd8ff]">
                            Dashboard <ArrowUpRight size={15} />
                        </Link>
                    ) : (
                        <>
                            <Link to="/login" className="text-[13px] text-white/85 transition hover:text-white">
                                Sign in
                            </Link>
                            <Link to="/register" className="flex items-center gap-2 bg-white px-5 py-3 text-[13px] font-semibold text-black transition hover:bg-[#c9edff]">
                                Get started <ArrowUpRight size={15} />
                            </Link>
                        </>
                    )}
                </div>

                <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="text-white md:hidden"
                    aria-label="Toggle navigation"
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? <X size={23} /> : <Menu size={23} />}
                </button>
            </div>

            {menuOpen && (
                <div className="absolute left-0 top-[82px] w-full border-b border-white/15 bg-[#06101d]/95 px-6 py-7 backdrop-blur-xl md:hidden">
                    <div className="flex flex-col gap-6">
                        <a onClick={() => setMenuOpen(false)} href="#product" className="text-sm text-white/90">Product</a>
                        <a onClick={() => setMenuOpen(false)} href="#workflow" className="text-sm text-white/90">How it works</a>
                        <a onClick={() => setMenuOpen(false)} href="#features" className="text-sm text-white/90">Features</a>
                        <div className="h-px bg-white/15" />
                        {isAuthenticated ? (
                            <Link onClick={() => setMenuOpen(false)} to="/dashboard" className="text-sm text-white">Dashboard</Link>
                        ) : (
                            <>
                                <Link onClick={() => setMenuOpen(false)} to="/login" className="text-sm text-white/90">Sign in</Link>
                                <Link onClick={() => setMenuOpen(false)} to="/register" className="text-sm font-semibold text-[#9fd8ff]">Get started</Link>
                            </>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
}

/* ─────────────────────────────────────
   HERO — GRAINIENT ONLY HERE
───────────────────────────────────── */

function Hero() {
    const { isAuthenticated } = useAuth();

    return (
        <section className="relative flex min-h-[760px] h-screen max-h-[1100px] w-full items-center justify-center overflow-hidden">

            {/* Hero-only animated Grainient background */}
            <div className="pointer-events-none absolute inset-0 z-0">
                <Grainient
                    colors={["#000000", "#4299cb", "#3492c2", "#58beee", "#9fd8ff"]}
                    bands={1}
                    softness={1}
                    flow={2}
                    scale={0.4}
                    speed={1.5}
                    silk={0.44}
                    grainAmount={0}
                    grainSize={0.5}
                    contrast={1.32}
                    saturation={1.29}
                    variation={8}
                    stir={1.15}
                    interactive={true}
                    clickSwirl={true}
                    className="absolute inset-0 h-full w-full"
                />
            </div>

            {/* Very subtle contrast layer, limited to Hero */}
            <div className="pointer-events-none absolute inset-0 z-[1] bg-black/10" />

            <Navigation />

            {/* Hero content */}
            <div className="relative z-10 mx-auto flex w-full max-w-[1100px] flex-col items-center px-6 pt-20 text-center">
                <div className="mb-8 flex items-center gap-3">
                    <span className="h-px w-7 bg-[#b5e6ff]" />
                    <span className="text-[10px] font-semibold tracking-[0.32em] text-white sm:text-[11px]">
                        FREELANCE MANAGEMENT, REIMAGINED
                    </span>
                    <span className="h-px w-7 bg-[#b5e6ff]" />
                </div>

                <h1 className="max-w-[1000px] text-[clamp(3.4rem,8.5vw,7.8rem)] font-semibold leading-[0.98] tracking-[-0.075em] text-white [text-shadow:0_3px_25px_rgba(0,0,0,0.25)]">
                    Your work.
                    <br />
                    Your world.
                    <br />
                    <span className="text-[#c4eaff]">In control.</span>
                </h1>

                <p className="mt-8 max-w-[530px] text-[15px] leading-7 text-white/95 [text-shadow:0_2px_14px_rgba(0,0,0,0.4)] sm:text-[17px] sm:leading-8">
                    The space behind your freelance business. Clients, projects, time
                    and invoices — connected in one thoughtful workspace.
                </p>

                <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
                    <Link
                        to={isAuthenticated ? "/dashboard" : "/register"}
                        className="group flex min-w-[178px] items-center justify-center gap-3 bg-white px-7 py-4 text-[13px] font-semibold text-black transition duration-300 hover:bg-[#c8edff]"
                    >
                        {isAuthenticated ? "Go to dashboard" : "Start your journey"}
                        <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>

                    <a
                        href="#product"
                        className="flex items-center gap-2 px-5 py-4 text-[13px] font-semibold text-white transition hover:text-[#b8e7ff]"
                    >
                        Explore FreelanceFlow <ArrowUpRight size={15} />
                    </a>
                </div>

                <div className="mt-20 flex items-center gap-3 text-[10px] font-semibold tracking-[0.24em] text-white/80">
                    <span className="h-px w-8 bg-white/60" />
                    A BETTER WAY TO WORK
                    <span className="h-px w-8 bg-white/60" />
                </div>
            </div>

            <div className="absolute bottom-8 right-8 z-10 hidden text-[10px] font-medium tracking-[0.2em] text-white/75 sm:block">
                SCROLL TO EXPLORE ↓
            </div>

            {/* Smoothly blends Hero into the shared page background */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-52 bg-gradient-to-b from-transparent via-[#080e16]/65 to-[#080e16]" />
        </section>
    );
}

/* ─────────────────────────────────────
   PRODUCT PREVIEW
───────────────────────────────────── */

function ProductPreview() {
    return (
        <div className="relative mx-auto w-full max-w-[1120px]">
            <div className="absolute -inset-8 bg-[#168bc5]/15 blur-[90px]" />

            <div className="relative border border-white/20 bg-[#07111d]/80 shadow-[0_40px_120px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
                <div className="flex h-12 items-center justify-between border-b border-white/15 px-5 sm:px-7">
                    <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#f87171]" />
                        <span className="h-2 w-2 rounded-full bg-[#fbbf24]" />
                        <span className="h-2 w-2 rounded-full bg-[#4ade80]" />
                    </div>
                    <span className="text-[10px] tracking-[0.16em] text-white/65">
                        FREELANCEFLOW WORKSPACE
                    </span>
                    <span className="hidden text-[10px] text-white/55 sm:block">PREVIEW</span>
                </div>

                <div className="grid min-h-[460px] grid-cols-1 md:grid-cols-[190px_1fr]">
                    <aside className="hidden border-r border-white/15 p-5 md:block">
                        <div className="mb-9 flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center bg-[#80cfff] text-black">
                                <Layers3 size={14} />
                            </div>
                            <span className="text-xs font-semibold text-white">Workspace</span>
                        </div>

                        <p className="mb-3 text-[9px] font-semibold tracking-[0.2em] text-white/55">
                            WORKSPACE
                        </p>

                        {[
                            ["Overview", true],
                            ["Projects", false],
                            ["Tasks", false],
                            ["Time tracking", false],
                            ["Clients", false],
                            ["Invoices", false],
                        ].map(([label, active]) => (
                            <div
                                key={label}
                                className={`mb-1 flex items-center gap-3 px-3 py-2.5 text-[11px] ${active ? "bg-[#7bc8f5]/15 text-[#b5e6ff]" : "text-white/70"
                                    }`}
                            >
                                <span className={`h-1.5 w-1.5 ${active ? "bg-[#82ceff]" : "bg-white/40"}`} />
                                {label}
                            </div>
                        ))}
                    </aside>

                    <div className="p-5 sm:p-8 lg:p-10">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#9fd8ff]">
                                    YOUR WORKSPACE
                                </p>
                                <h3 className="mt-2 text-2xl font-medium tracking-[-0.06em] text-white sm:text-3xl">
                                    Good work starts here.
                                </h3>
                                <p className="mt-2 text-xs text-white/70">
                                    Your business, organised in one place.
                                </p>
                            </div>
                            <div className="border border-white/20 px-3 py-2 text-[10px] text-white/65">
                                Workspace preview
                            </div>
                        </div>

                        <div className="mt-9 grid grid-cols-2 gap-3 lg:grid-cols-4">
                            {[
                                { label: "CLIENTS", value: "Your clients", icon: Users2 },
                                { label: "PROJECTS", value: "Your projects", icon: Layers3 },
                                { label: "TIME", value: "Track hours", icon: Clock3 },
                                { label: "INVOICES", value: "Manage billing", icon: ReceiptText },
                            ].map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div key={item.label} className="border border-white/15 bg-white/[0.035] p-4">
                                        <Icon size={16} className="text-[#9fd8ff]" />
                                        <p className="mt-5 text-[9px] font-semibold tracking-[0.16em] text-white/60">
                                            {item.label}
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-white">
                                            {item.value}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
                            <div className="border border-white/15 bg-white/[0.035] p-5 sm:p-6">
                                <div className="flex items-center justify-between">
                                    <p className="text-xs font-semibold text-white">Project overview</p>
                                    <span className="text-[10px] text-white/60">Preview</span>
                                </div>

                                {[
                                    { name: "Website redesign", status: "In progress", width: "72%" },
                                    { name: "Brand identity", status: "In progress", width: "48%" },
                                    { name: "Mobile experience", status: "Planning", width: "24%" },
                                ].map((project) => (
                                    <div key={project.name} className="mt-6">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-[11px] text-white/90">{project.name}</span>
                                            <span className="text-[10px] text-white/65">{project.status}</span>
                                        </div>
                                        <div className="mt-3 h-[3px] w-full bg-white/15">
                                            <div
                                                className="h-full bg-gradient-to-r from-[#3492c2] to-[#9fd8ff]"
                                                style={{ width: project.width }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-col justify-between border border-white/15 bg-white/[0.035] p-5 sm:p-6">
                                <div>
                                    <p className="text-xs font-semibold text-white">Stay in control.</p>
                                    <p className="mt-2 text-[11px] leading-6 text-white/70">
                                        Keep your projects, tasks and business activity connected.
                                    </p>
                                </div>

                                <div className="mt-8 space-y-4">
                                    {[
                                        "Organise your projects",
                                        "Keep track of your time",
                                        "Manage client invoices",
                                    ].map((item) => (
                                        <div key={item} className="flex items-center gap-3">
                                            <span className="flex h-5 w-5 items-center justify-center bg-[#7bc8f5]/15 text-[#b5e6ff]">
                                                <Check size={11} />
                                            </span>
                                            <span className="text-[10px] text-white/85">{item}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <p className="mt-4 text-center text-[10px] tracking-[0.08em] text-white/60">
                AN ILLUSTRATIVE LOOK AT THE FREELANCEFLOW WORKSPACE
            </p>
        </div>
    );
}

/* ─────────────────────────────────────
   PRODUCT SECTION
───────────────────────────────────── */

function ProductSection() {
    return (
        <section id="product" className="relative scroll-mt-10 bg-transparent px-5 py-28 sm:px-8 sm:py-36 lg:px-14">
            <div className="mx-auto max-w-[1300px]">
                <div className="mx-auto mb-20 max-w-[760px] text-center">
                    <p className="text-[10px] font-semibold tracking-[0.3em] text-[#b5e6ff]">
                        ONE CONNECTED WORKSPACE
                    </p>
                    <h2 className="mt-7 text-4xl font-medium leading-[1.08] tracking-[-0.065em] text-white [text-shadow:0_2px_20px_rgba(0,0,0,0.35)] sm:text-6xl lg:text-7xl">
                        Everything connected.
                        <br />
                        <span className="text-[#c4eaff]">Nothing overlooked.</span>
                    </h2>
                    <p className="mx-auto mt-7 max-w-[530px] text-sm leading-7 text-white/90 sm:text-base">
                        Running a freelance business involves more than doing great work.
                        FreelanceFlow brings the moving parts together.
                    </p>
                </div>

                <ProductPreview />
            </div>
        </section>
    );
}

/* ─────────────────────────────────────
   WORKFLOW SECTION
───────────────────────────────────── */

function WorkflowSection() {
    const steps = [
        {
            number: "01",
            title: "Bring your clients together.",
            description: "Keep client information organised and accessible, without searching through scattered conversations.",
        },
        {
            number: "02",
            title: "Give every project a place.",
            description: "Create projects, organise tasks and understand what needs your attention.",
        },
        {
            number: "03",
            title: "Make your time count.",
            description: "Track the time you spend working and keep your work activity organised.",
        },
        {
            number: "04",
            title: "Keep billing in motion.",
            description: "Create and manage invoices as part of your freelance workflow.",
        },
    ];

    return (
        <section id="workflow" className="relative scroll-mt-10 bg-transparent px-5 py-28 sm:px-8 sm:py-36 lg:px-14">
            <div className="mx-auto grid max-w-[1300px] gap-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-28">
                <div className="lg:sticky lg:top-24 lg:h-fit">
                    <p className="text-[10px] font-semibold tracking-[0.3em] text-[#b5e6ff]">
                        A MORE NATURAL WORKFLOW
                    </p>
                    <h2 className="mt-7 text-5xl font-medium leading-[1.04] tracking-[-0.07em] text-white [text-shadow:0_2px_20px_rgba(0,0,0,0.35)] sm:text-6xl lg:text-7xl">
                        From first
                        <br />
                        conversation
                        <br />
                        <span className="text-[#c4eaff]">to final invoice.</span>
                    </h2>
                    <p className="mt-8 max-w-[390px] text-sm leading-7 text-white/90">
                        Your freelance work has a flow. Your tools should follow it.
                        Bring each part of your business into one connected process.
                    </p>
                    <a href="#features" className="mt-9 inline-flex items-center gap-3 text-xs font-semibold text-[#b5e6ff] transition hover:gap-5">
                        Discover what you can do <ArrowRight size={15} />
                    </a>
                </div>

                <div className="border-t border-white/30">
                    {steps.map((step) => (
                        <div
                            key={step.number}
                            className="grid grid-cols-[45px_1fr] gap-5 border-b border-white/30 py-9 sm:grid-cols-[65px_1fr] sm:py-12"
                        >
                            <span className="pt-1 text-xs font-semibold tracking-[0.15em] text-[#b5e6ff]">
                                {step.number}
                            </span>
                            <div>
                                <h3 className="text-xl font-medium tracking-[-0.04em] text-white sm:text-2xl">
                                    {step.title}
                                </h3>
                                <p className="mt-4 max-w-[450px] text-sm leading-7 text-white/85">
                                    {step.description}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ─────────────────────────────────────
   FEATURES SECTION
───────────────────────────────────── */

function FeaturesSection() {
    const features = [
        {
            icon: Users2,
            title: <>Client relationships.<br />Clearly organised.</>,
            description: "Keep the people behind your projects organised with a dedicated place for client information.",
        },
        {
            icon: Layers3,
            title: <>Projects and tasks.<br />In perspective.</>,
            description: "Organise your work into projects and tasks so you can focus on what comes next.",
        },
        {
            icon: Clock3,
            title: <>Time tracking.<br />Work with clarity.</>,
            description: "Record time spent on your work and keep your working activity connected to your projects.",
        },
        {
            icon: ReceiptText,
            title: <>Invoices.<br />Ready when you are.</>,
            description: "Create and manage invoices without separating your billing workflow from the rest of your business.",
        },
    ];

    return (
        <section id="features" className="relative scroll-mt-10 bg-transparent px-5 py-28 sm:px-8 sm:py-36 lg:px-14">
            <div className="mx-auto max-w-[1300px]">
                <div className="max-w-[750px]">
                    <p className="text-[10px] font-semibold tracking-[0.3em] text-[#b5e6ff]">
                        MADE FOR YOUR WAY OF WORKING
                    </p>
                    <h2 className="mt-7 text-5xl font-medium leading-[1.05] tracking-[-0.07em] text-white [text-shadow:0_2px_20px_rgba(0,0,0,0.35)] sm:text-7xl">
                        Less managing.
                        <br />
                        <span className="text-[#c4eaff]">More making.</span>
                    </h2>
                </div>

                {/* Transparent feature layout — dividers instead of background cards */}
                <div className="mt-20 grid gap-x-12 md:grid-cols-2">
                    {features.map((feature, index) => {
                        const Icon = feature.icon;

                        return (
                            <div
                                key={index}
                                className={`group relative min-h-[270px] border-t border-white/20 py-9 sm:py-11 ${index >= 2 ? "md:border-b-0" : ""
                                    }`}
                            >
                                <Icon size={25} className="text-[#9fd8ff] transition-transform duration-300 group-hover:-translate-y-1" />

                                <h3 className="mt-12 text-2xl font-medium tracking-[-0.05em] text-white sm:text-3xl">
                                    {feature.title}
                                </h3>

                                <p className="mt-4 max-w-[360px] text-sm leading-7 text-white/85">
                                    {feature.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

/* ─────────────────────────────────────
   FINAL CTA
───────────────────────────────────── */

function FinalCTA() {
    const { isAuthenticated } = useAuth();

    return (
        <section className="relative overflow-hidden bg-transparent px-5 py-32 text-center sm:px-8 sm:py-40">
            <div className="relative mx-auto max-w-[850px]">
                <p className="text-[10px] font-semibold tracking-[0.3em] text-[#b5e6ff]">
                    YOUR NEXT CHAPTER STARTS HERE
                </p>
                <h2 className="mt-8 text-5xl font-medium leading-[1.04] tracking-[-0.07em] text-white [text-shadow:0_2px_20px_rgba(0,0,0,0.35)] sm:text-7xl lg:text-8xl">
                    Make space
                    <br />
                    <span className="text-[#c4eaff]">for better work.</span>
                </h2>
                <p className="mx-auto mt-8 max-w-[440px] text-sm leading-7 text-white/90 sm:text-base">
                    Bring your freelance business together and spend more time doing
                    the work you love.
                </p>
                <Link
                    to={isAuthenticated ? "/dashboard" : "/register"}
                    className="group mt-10 inline-flex items-center gap-4 bg-white px-8 py-4 text-[13px] font-semibold text-black transition duration-300 hover:bg-[#c8edff]"
                >
                    {isAuthenticated ? "Open your workspace" : "Get started with FreelanceFlow"}
                    <MoveUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                </Link>
            </div>
        </section>
    );
}

/* ─────────────────────────────────────
   FOOTER
───────────────────────────────────── */

function Footer() {
    return (
        <footer className="relative border-t border-white/20 bg-transparent px-5 py-9 sm:px-8 lg:px-14">
            <div className="mx-auto flex max-w-[1500px] flex-col items-center justify-between gap-5 sm:flex-row">
                <Link to="/" className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center bg-white text-black">
                        <Layers3 size={15} />
                    </div>
                    <span className="text-sm font-semibold tracking-[-0.5px] text-white">
                        Freelance<span className="text-[#9fd8ff]">Flow</span>
                    </span>
                </Link>

                <p className="text-center text-[11px] text-white/75">
                    A clearer way to manage your freelance business.
                </p>

                <p className="text-[10px] tracking-[0.1em] text-white/65">
                    © {new Date().getFullYear()} FREELANCEFLOW
                </p>
            </div>
        </footer>
    );
}

/* ─────────────────────────────────────
   LANDING PAGE
───────────────────────────────────── */

export default function LandingPage() {
    return (
        <main className="relative min-h-screen overflow-hidden bg-[#080e16] font-sans">
            {/* One shared dark canvas.
          No global Grainient and no fixed background overlay. */}

            <Hero />
            <ProductSection />
            <WorkflowSection />
            <FeaturesSection />
            <FinalCTA />
            <Footer />
        </main>
    );
}
