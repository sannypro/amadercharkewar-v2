import {it,expect} from 'vitest';
import {readContactText,contactBlocks,contactTextSchema,CONTACT_DEFAULTS} from './contact-content';
it('preserves original content when database content is missing',()=>expect(readContactText(null)).toEqual(CONTACT_DEFAULTS));
it('supports text-only edits while rejecting non-text input',()=>{expect(readContactText(contactBlocks({...CONTACT_DEFAULTS,title:'নতুন শিরোনাম'}))).toEqual({...CONTACT_DEFAULTS,title:'নতুন শিরোনাম'});expect(contactTextSchema.safeParse({...CONTACT_DEFAULTS,title:{script:'unsafe'}}).success).toBe(false);});
