import React, { useState, useEffect } from 'react'
import MovingIcon from '../Components/MovingIcon'

const About = () => {
    const [teamData, setTeamData] = useState({ governingBody: [], generalMembers: [] });

    useEffect(() => {
        fetch(`${import.meta.env.BASE_URL}team.json`)
            .then(res => res.json())
            .then(data => setTeamData(data))
            .catch(err => console.error("Error loading team data:", err));
    }, []);

    const resolvePath = (path) => {
        if (!path) return null;
        if (path.startsWith('http') || path.startsWith('data:')) return path;
        return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
    };

    const TeamMemberAvatar = ({ photo, name }) => {
        const [hasError, setHasError] = useState(false);
        const resolved = resolvePath(photo);

        return (
            <div className="team-avatar-placeholder">
                {resolved && !hasError ? (
                    <img 
                        src={resolved} 
                        alt={name} 
                        loading="lazy" 
                        onError={() => setHasError(true)} 
                    />
                ) : (
                    <MovingIcon name="user" size={44} color="var(--primary)" strokeWidth={1.5} />
                )}
            </div>
        );
    };

    const GeneralMemberAvatar = ({ photo, name }) => {
        const [hasError, setHasError] = useState(false);
        const resolved = resolvePath(photo);

        return (
            <div className="member-avatar">
                {resolved && !hasError ? (
                    <img 
                        src={resolved} 
                        alt={name} 
                        loading="lazy" 
                        onError={() => setHasError(true)} 
                    />
                ) : (
                    <MovingIcon name="user" size={18} color="var(--secondary)" strokeWidth={1.5} />
                )}
            </div>
        );
    };

    return (
        <main className="page-container">
            <div className="page-header">
                <span className="section-label">Who We Are</span>
                <h1 className="page-title">
                    Rooted in <br /><span className="text-leaf">Sariam</span>
                </h1>
                <p className="page-subtitle">
                    A grassroots movement blooming from Debithakurbari, Jalpaiguri, dedicated to nurturing our environment and empowering youth through nature.
                </p>
            </div>

            <section className="content-section">
                <div className="text-block">
                    <h2>Our Genesis</h2>
                    <p>
                        Sariam Praner Spandan was not built in a day; it grew organically from the simple realization that our local forests were quiet. What started as small groups of concerned citizens looking after neighborhood saplings has blossomed into a fully registered non-governmental organization. We are based out of Sariam, Jalpaiguri, and operate on the philosophy that true conservation begins in our own backyards.
                    </p>
                </div>
                
                <div className="text-block mt-4">
                    <h2>Our Mission & Vision</h2>
                    <p>
                        Our mission is to establish a <strong>Living Editorial Initiative</strong> — an open, accessible movement where the youth document their relationship with nature and actively participate in restoring it. Our vision is a self-sustaining ecosystem where community-driven plantation drives, environmental education, and organic farming become the standard norm for society.
                    </p>
                </div>
            </section>

            <section className="team-section">
                <div className="gallery-header" style={{ marginBottom: '3rem' }}>
                    <span className="section-label">The Governing Body</span>
                    <h2 className="gallery-title" style={{ fontSize: '2.5rem' }}>Meet the <span className="text-leaf">Guardians</span></h2>
                </div>
                
                <div className="team-grid">
                    {teamData.governingBody.map((member, idx) => (
                        <div key={idx} className="team-card">
                            <TeamMemberAvatar photo={member.photo} name={member.name} />
                            <h3>{member.name}</h3>
                            <p className="team-role">{member.role}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="members-list-section">
                <div className="gallery-header" style={{ marginBottom: '3rem', textAlign: 'center' }}>
                    <h2 className="gallery-title" style={{ fontSize: '2rem' }}>General <span className="text-leaf">Members</span></h2>
                    <p className="page-subtitle" style={{ margin: '1rem auto 0', maxWidth: '600px' }}>
                        The roots of our organization. These dedicated individuals form the core volunteer base that drives our daily initiatives.
                    </p>
                </div>
                
                <div className="members-grid">
                    {teamData.generalMembers.map((member, idx) => {
                        const isObj = typeof member === 'object' && member !== null;
                        const name = isObj ? member.name : member;
                        const photo = isObj ? member.photo : null;

                        return (
                            <div key={idx} className="member-item">
                                <GeneralMemberAvatar photo={photo} name={name} />
                                <span>{name}</span>
                            </div>
                        );
                    })}
                </div>
            </section>

            <style jsx>{`
                .page-container {
                    padding: 10rem 5% 5rem;
                    max-width: 1400px;
                    margin: 0 auto;
                }
                .page-header {
                    margin-bottom: 5rem;
                    max-width: 800px;
                }
                .page-title {
                    font-size: clamp(3rem, 6vw, 4.5rem);
                    line-height: 1.1;
                    color: var(--primary);
                    margin-top: 1rem;
                    font-weight: 800;
                }
                .page-subtitle {
                    font-size: 1.25rem;
                    color: var(--text-secondary);
                    margin-top: 1.5rem;
                    line-height: 1.7;
                    max-width: 650px;
                }
                .text-leaf {
                    color: var(--secondary);
                }
                .content-section {
                    display: grid;
                    grid-template-columns: 1fr;
                    gap: 3rem;
                    margin-bottom: 6rem;
                }
                @media (min-width: 900px) {
                    .content-section { grid-template-columns: 1fr 1fr; }
                }
                .text-block h2 {
                    font-size: 2rem;
                    color: var(--primary);
                    margin-bottom: 1.5rem;
                }
                .text-block p {
                    font-size: 1.1rem;
                    color: var(--text-secondary);
                    line-height: 1.8;
                }
                .team-section {
                    background: var(--surface-container);
                    padding: 5rem 3rem;
                    border-radius: var(--radius-xl);
                    margin-bottom: 4rem;
                }
                .team-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
                    gap: 2rem;
                }
                .team-card {
                    background: var(--bg-main);
                    padding: 2.5rem 1.5rem;
                    border-radius: var(--radius-lg);
                    text-align: center;
                    border: 1px solid var(--outline-variant);
                    transition: var(--transition);
                }
                .team-card:hover {
                    border-color: var(--secondary);
                    transform: translateY(-5px);
                }
                .team-avatar-placeholder {
                    width: 110px;
                    height: 110px;
                    background: rgba(30, 81, 40, 0.08);
                    color: var(--primary);
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 1.5rem;
                    overflow: hidden;
                    border: 3px solid #ffffff;
                    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
                    transition: var(--transition);
                }
                .team-card:hover .team-avatar-placeholder {
                    border-color: var(--secondary);
                    box-shadow: 0 8px 24px rgba(37, 108, 44, 0.2);
                }
                .team-avatar-placeholder img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    object-position: center top;
                    transition: transform 0.4s ease;
                }
                .team-card:hover .team-avatar-placeholder img {
                    transform: scale(1.06);
                }
                .team-card h3 {
                    color: var(--primary);
                    font-size: 1.25rem;
                    margin-bottom: 0.5rem;
                    font-weight: 700;
                }
                .team-role {
                    color: var(--secondary);
                    font-weight: 600;
                    font-size: 0.9rem;
                    letter-spacing: 0.5px;
                }

                .members-list-section {
                    background: transparent;
                    padding: 3.5rem 3rem;
                    border-radius: var(--radius-xl);
                    border: 1px dashed var(--outline-variant);
                }
                .members-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
                    gap: 1.25rem;
                    margin-top: 3rem;
                }
                .member-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 1.05rem;
                    color: var(--primary);
                    font-weight: 500;
                    background: var(--surface-container);
                    padding: 0.75rem 1rem;
                    border-radius: var(--radius-md);
                    border: 1px solid var(--outline-variant);
                    transition: var(--transition);
                }
                .member-item:hover {
                    border-color: var(--secondary);
                    transform: translateY(-2px);
                    background: var(--surface-lowest);
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
                }
                .member-avatar {
                    width: 38px;
                    height: 38px;
                    border-radius: 50%;
                    overflow: hidden;
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: rgba(30, 81, 40, 0.08);
                    color: var(--secondary);
                    border: 2px solid #ffffff;
                    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
                    transition: var(--transition);
                }
                .member-item:hover .member-avatar {
                    border-color: var(--secondary);
                    transform: scale(1.08);
                }
                .member-avatar img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    object-position: center top;
                }
                @media (max-width: 600px) {
                    .team-section { padding: 3rem 1.5rem; }
                    .members-list-section { padding: 2rem 1rem; }
                }
            `}</style>
        </main>
    )
}

export default About
