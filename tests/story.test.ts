import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { startersSql } from '../scripts/starters-sql.ts';
import { fillStory, paragraphs, parseBody, slugify, storyText, uniqueBlanks } from '../src/lib/story.ts';
import starters from '../stories/starters.json' with { type: 'json' };

describe('stories', () => {
  const parts = parseBody('The {1:animal} ran. {1:animal} was {2:adjective}.');

  it('asks for a repeated blank once', () => {
    expect(uniqueBlanks(parts)).toEqual([
      { id: 1, type: 'animal' },
      { id: 2, type: 'adjective' },
    ]);
  });

  it('fills blanks and capitalizes the start of a sentence', () => {
    expect(storyText(parts, { 1: ' walrus ', 2: 'soggy' })).toBe('The walrus ran. Walrus was soggy.');
    expect(fillStory(parts, { 1: 'walrus' })[1]).toEqual({ text: 'walrus', blankId: 1 });
  });

  it('capitalizes inside an opening quote', () => {
    expect(storyText(parseBody('"{1:exclamation}!" they said.'), { 1: 'yikes' })).toBe('"Yikes!" they said.');
  });

  it('drops typed punctuation when the story has its own', () => {
    const shout = parseBody('"{1:exclamation}!" they said.');
    expect(storyText(shout, { 1: 'Halt!' })).toBe('"Halt!" they said.');
    expect(storyText(shout, { 1: '!!!' })).toBe('"!!!!" they said.');
    expect(storyText(parseBody('They shouted {1:exclamation} twice.'), { 1: 'Halt!' })).toBe('They shouted Halt! twice.');
  });

  it.each([
    ['walrus', 'A walrus'],
    ['otter', 'An otter'],
    ['unicorn', 'A unicorn'],
    ['umbrella', 'An umbrella'],
    ['hourglass', 'An hourglass'],
  ])('picks a or an for %s', (word, expected) => {
    expect(storyText(parseBody('An {1:noun} fell.'), { 1: word })).toBe(`${expected} fell.`);
    expect(storyText(parseBody('It is a {1:noun}.'), { 1: word })).toBe(`It is ${expected.toLowerCase()}.`);
  });

  it('splits paragraphs and keeps blanks', () => {
    const story = parseBody('One {1:noun}.\n\n{2:noun} two.');
    expect(paragraphs(fillStory(story, { 1: 'lamp', 2: 'hat' }))).toEqual([
      [{ text: 'One ' }, { text: 'lamp', blankId: 1 }, { text: '.' }],
      [{ text: 'Hat', blankId: 2 }, { text: ' two.' }],
    ]);
  });

  it.each(['{1:spaceship}', '{adjective}', 'open {1:noun', '{1:noun} {1:verb}'])('rejects %s', (body) => {
    expect(() => parseBody(body)).toThrow();
  });

  it('makes slugs', () => {
    expect(slugify("Grandma's Café: Part 2!")).toBe('grandmas-cafe-part-2');
  });

  it('keeps the starter migration in step with the story file', () => {
    const file = readFileSync('migrations/0002_starters.sql', 'utf8');
    expect(file).toBe(startersSql(starters));
  });
});
