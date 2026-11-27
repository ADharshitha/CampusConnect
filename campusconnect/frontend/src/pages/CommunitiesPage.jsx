import React, { useState } from 'react';
import {
  Layers,
  Users,
  Sparkles,
  Code,
  Cpu,
  Globe,
  ShieldCheck,
  CheckCircle,
  MessageSquare
} from 'lucide-react';

const COMMUNITIES = [
  {
    id: 'ai-ml',
    name: 'Artificial Intelligence & Machine Learning',
    tag: 'AI',
    icon: Sparkles,
    members: 42,
    description: 'Large Language Models, neural networks, PyTorch workflows, and applied research.',
    color: 'from-blush-500 to-blush-400'
  },
  {
    id: 'dsa-cp',
    name: 'Competitive Programming & Problem Solving',
    tag: 'Algorithms',
    icon: Code,
    members: 58,
    description: 'Dynamic programming, problem-solving workshops, and contest preparation.',
    color: 'from-brand-600 to-brand-500'
  },
  {
    id: 'web-dev',
    name: 'Modern Full-Stack Web Development',
    tag: 'WebDev',
    icon: Globe,
    members: 65,
    description: 'React, Tailwind CSS, TypeScript, REST APIs, and accessible UI engineering.',
    color: 'from-brand-700 to-brand-500'
  },
  {
    id: 'systems',
    name: 'Distributed Systems & Database Internals',
    tag: 'DistributedSystems',
    icon: Cpu,
    members: 31,
    description: 'Consensus protocols, storage engines, Rust engineering, and microservices.',
    color: 'from-blush-600 to-brand-600'
  },
  {
    id: 'cloud-devops',
    name: 'Cloud Native & DevSecOps',
    tag: 'DevOps',
    icon: ShieldCheck,
    members: 27,
    description: 'Kubernetes autoscaling, Docker containerization, and CI/CD pipelines.',
    color: 'from-blush-500 to-brand-500'
  }
];

export default function CommunitiesPage({ setCurrentTab }) {
  const [joined, setJoined] = useState({ 'ai-ml': true, 'dsa-cp': true });

  const toggleJoin = (id) => {
    setJoined(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 space-y-5">
      {/* Banner */}
      <div className="linkedin-card p-6 bg-gradient-to-r from-brand-700 via-brand-600 to-blush-500 text-white">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Layers className="w-5 h-5 text-blush-100" />
          <span>Student Tech Communities</span>
        </h1>
        <p className="text-xs text-brand-50 mt-1 max-w-xl">
          Join campus hubs aligned with your technical interests. Collaborate on hackathons, share research papers, and connect with peers.
        </p>
      </div>

      {/* Grid of communities */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {COMMUNITIES.map((c) => {
          const Icon = c.icon;
          const isMember = joined[c.id];

          return (
            <div key={c.id} className="linkedin-card overflow-hidden flex flex-col justify-between">
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${c.color} text-white flex items-center justify-center shadow-md`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-gray-900">{c.name}</h3>
                      <span className="text-[11px] text-gray-500 font-medium flex items-center gap-1 mt-0.5">
                        <Users className="w-3 h-3 text-brand-600" /> {c.members + (isMember ? 1 : 0)} students enrolled
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed">
                  {c.description}
                </p>

                <div className="pt-1 flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                    #{c.tag}
                  </span>
                  <span className="text-[10px] font-semibold text-blush-700 bg-blush-50 px-2 py-0.5 rounded border border-blush-200">
                    Open Discussion
                  </span>
                </div>
              </div>

              <div className="px-5 py-3 bg-blush-50/60 border-t border-blush-100 flex items-center justify-between text-xs">
                <button
                  onClick={() => setCurrentTab('home')}
                  className="text-brand-700 hover:text-brand-800 font-semibold flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>View Feed Posts</span>
                </button>

                <button
                  onClick={() => toggleJoin(c.id)}
                  className={`px-4 py-1.5 rounded-full font-bold transition flex items-center space-x-1 ${
                    isMember
                      ? 'bg-blush-100 text-gray-700 hover:bg-blush-200'
                      : 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm'
                  }`}
                >
                  {isMember ? (
                    <>
                      <CheckCircle className="w-3.5 h-3.5 text-brand-600" />
                      <span>Joined</span>
                    </>
                  ) : (
                    <span>Join Group</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
