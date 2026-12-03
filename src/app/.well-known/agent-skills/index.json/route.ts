import { skillDigest, skills, type SkillName } from '@/lib/agent-skills';
import { absoluteUrl } from '@/lib/seo';

// Agent Skills Discovery index (v0.2.0).
export const dynamic = 'force-static';

export function GET() {
    return Response.json({
        $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
        skills: (Object.keys(skills) as SkillName[]).map(name => ({
            name,
            type: 'skill-md',
            description: skills[name].description,
            url: absoluteUrl(`/.well-known/agent-skills/${name}/SKILL.md`),
            digest: skillDigest(name),
        })),
    }, { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600' } });
}
