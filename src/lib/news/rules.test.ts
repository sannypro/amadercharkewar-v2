import { describe,it,expect } from 'vitest';
import {parseFeed,normalizedUrl,safeUrl,relevance,similarity,FREE_MODEL} from './rules';
describe('news safeguards',()=>{
 it('normalizes duplicate source URLs',()=>expect(normalizedUrl('https://amarbikrampur.com/story/?utm_source=x#part')).toBe('https://amarbikrampur.com/story'));
 it('rejects private URLs',()=>expect(()=>safeUrl('https://127.0.0.1/a')).toThrow());
 it('reads official RSS dates',()=>expect(parseFeed('<rss><channel><item><title>মুন্সিগঞ্জ</title><link>https://amarbikrampur.com/story</link><pubDate>Fri, 13 Nov 2026 01:00:00 GMT</pubDate></item></channel></rss>')[0]?.date).toBe('2026-11-13T01:00:00.000Z'));
 it('reads Atom',()=>expect(parseFeed('<feed><entry><title>সংবাদ</title><link href="https://amarbikrampur.com/story" rel="alternate"/></entry></feed>')).toHaveLength(1));
 it('prioritizes Char Kewar',()=>expect(relevance({title:'চরকেওয়ার সড়ক',description:'',url:'',date:null},['মুন্সিগঞ্জ'])).toBe(100));
 it('rejects unrelated stories',()=>expect(relevance({title:'International sports',description:'',url:'',date:null},['মুন্সিগঞ্জ'])).toBe(0));
 it('identifies matching headlines',()=>expect(similarity('মুন্সিগঞ্জ নতুন সড়ক','মুন্সিগঞ্জ নতুন সড়ক')).toBe(1));
 it('rejects XML entities',()=>expect(()=>parseFeed('<!DOCTYPE rss><rss/>')).toThrow());
 it('uses a documented free text model',()=>expect(FREE_MODEL).toBe('gemini-3.5-flash-lite'));
});
