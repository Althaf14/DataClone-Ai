import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
    ShieldCheck, 
    Zap, 
    FileSearch, 
    Users, 
    Activity, 
    ShieldAlert, 
    ChevronRight, 
    ScanLine 
} from 'lucide-react';

const FeatureCard = ({ icon: Icon, title, description, delay }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay }}
        className="glass-card p-8 flex flex-col gap-4 group"
    >
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
            <Icon className="w-6 h-6 text-primary group-hover:scale-110 transition-transform" />
        </div>
        <div>
            <h3 className="text-xl font-bold mb-3">{title}</h3>
            <p className="text-gray-400 leading-relaxed text-sm">
                {description}
            </p>
        </div>
    </motion.div>
);

const HomePage = () => {
    const navigate = useNavigate();

    const features = [
        {
            icon: FileSearch,
            title: "Metadata Analysis",
            description: "Extract and verify deep EXIF data, origin trails, and hidden timestamps to uncover the true history of any document."
        },
        {
            icon: Zap,
            title: "Error Level Analysis",
            description: "Highlight compressed inconsistencies and spliced regions using advanced ML-driven pixel variance technology."
        },
        {
            icon: ShieldCheck,
            title: "Authenticity Scoring",
            description: "Receive an immediate, legally defensible confidence score backed by cryptographic evidence logs."
        },
        {
            icon: Users,
            title: "Cross-Identity Linkage",
            description: "Map connected identities across massive datasets to uncover fraud networks and institutional risks."
        },
        {
            icon: Activity,
            title: "Real-Time Processing",
            description: "Streamline onboarding with sub-second analysis that scales effortlessly with your volume."
        },
        {
            icon: ShieldAlert,
            title: "Continuous Monitoring",
            description: "Stay ahead of emerging threats with persistent surveillance and adaptive threat intelligence."
        }
    ];

    return (
        <div className="space-y-24 pb-20">
            {/* Hero Section */}
            <section className="relative pt-10 pb-20 flex flex-col items-center text-center">
                {/* Background Glow */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-primary/10 blur-[120px] rounded-full -z-10" />
                
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 mb-8"
                >
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Next-Gen Forensic Engine V2.0</span>
                </motion.div>

                <motion.h1 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="text-5xl md:text-7xl font-bold tracking-tight mb-8 max-w-4xl leading-[1.1]"
                >
                    Unmask Deception with <br />
                    <span className="text-gradient">Unparalleled Precision</span>
                </motion.h1>

                <motion.p 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-gray-400 text-lg md:text-xl max-w-2xl mb-12 leading-relaxed"
                >
                    Deploy military-grade AI to instantly detect document forgeries, verify identities, and safeguard your organization's truth in a world of digital illusions.
                </motion.p>

                <motion.button
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 }}
                    onClick={() => navigate('/dashboard')}
                    className="btn-primary px-8 py-4 flex items-center gap-3 text-lg group shadow-2xl shadow-primary/20"
                >
                    <ScanLine className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                    Start Scanning
                </motion.button>
            </section>

            {/* Features Section */}
            <section className="space-y-16">
                <div className="text-center space-y-4 max-w-3xl mx-auto">
                    <motion.h2 
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        className="text-3xl md:text-4xl font-bold tracking-tight"
                    >
                        Comprehensive Forensic Arsenal
                    </motion.h2>
                    <motion.p 
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        className="text-gray-500 leading-relaxed"
                    >
                        Our unified platform combines advanced optical character recognition, pixel-level manipulation detection, and behavioral biometrics.
                    </motion.p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {features.map((feature, index) => (
                        <FeatureCard 
                            key={feature.title}
                            {...feature}
                            delay={0.1 * (index % 3)}
                        />
                    ))}
                </div>
            </section>

            {/* CTA Banner or Additional Info can go here */}
        </div>
    );
};

export default HomePage;
