import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const teamDataPath = path.resolve('public/team.json');
const teamDir = path.resolve('public/team');

const teamData = JSON.parse(fs.readFileSync(teamDataPath, 'utf8'));

function getInitials(name) {
    const cleaned = name.replace(/^(Mr\.|Mrs\.|Ms\.|Dr\.)\s*/i, '').trim();
    const parts = cleaned.split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
}

async function createPlaceholder(filename, name, role) {
    const filePath = path.join(teamDir, filename);
    const initials = getInitials(name);
    
    // Create an SVG with soft green palette consistent with the site
    const svg = `
    <svg width="400" height="400" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#1e5128" />
                <stop offset="100%" stop-color="#013a13" />
            </linearGradient>
            <radialGradient id="ring" cx="50%" cy="50%" r="50%">
                <stop offset="70%" stop-color="#256c2c" stop-opacity="0.3" />
                <stop offset="100%" stop-color="#256c2c" stop-opacity="0" />
            </radialGradient>
        </defs>
        <rect width="400" height="400" fill="url(#bg)" />
        <circle cx="200" cy="200" r="160" fill="url(#ring)" />
        <circle cx="200" cy="200" r="120" fill="#256c2c" fill-opacity="0.25" stroke="#ffffff" stroke-width="4" stroke-opacity="0.3" />
        <text x="200" y="225" font-family="Arial, Helvetica, sans-serif" font-size="80" font-weight="bold" fill="#ffffff" text-anchor="middle" letter-spacing="4">${initials}</text>
    </svg>
    `;

    await sharp(Buffer.from(svg))
        .jpeg({ quality: 90 })
        .toFile(filePath);
    
    console.log(`Created placeholder for ${name} -> ${filename}`);
}

async function main() {
    const allMembers = [
        ...teamData.governingBody,
        ...teamData.generalMembers
    ];

    for (const member of allMembers) {
        if (member.photo) {
            const filename = path.basename(member.photo);
            await createPlaceholder(filename, member.name, member.role || 'Member');
        }
    }
    console.log('All placeholders created successfully!');
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
