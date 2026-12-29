<script setup lang="ts">
const routes = [
  ['/api/v1/stories', 'Every story, newest first. Takes limit (up to 50) and offset.'],
  ['/api/v1/stories/latest', "This week's story."],
  ['/api/v1/stories/random', 'A random story. Add exclude with a slug to skip one.'],
  ['/api/v1/stories/{slug}', 'One story.'],
];
const example = `{
  "slug": "penguin-hired-as",
  "title": "Penguin hired as ____",
  "section": "animals",
  "dateline": "Port Snowly",
  "photo": { "url": "https://…", "caption": "The penguin at work on Tuesday…" },
  "headline": ["Penguin hired as ", { "id": 2, "type": "job" }],
  "parts": ["A penguin named ", { "id": 1, "type": "name" }, " has started work…"],
  "blanks": [
    { "id": 1, "type": "name", "ask": "a name", "help": "A first name", "example": "Gertrude" }
  ]
}`;
</script>

<template>
  <main id="main" tabindex="-1" class="outline-none">
    <div class="container-page max-w-[60rem] py-8">
      <h1 class="headline text-[clamp(3rem,8vw,6rem)]">Print our stories</h1>
      <p class="mt-5 font-story text-2xl leading-snug">
        The stories in this paper are also a small JSON API, so you can build your own version of the game. It only reads
        stories, and it allows 60 requests a minute.
      </p>
      <dl class="mt-8">
        <div v-for="[path, text] in routes" :key="path" class="border-t border-ink/40 py-4">
          <dt class="font-mono text-base font-bold break-all">GET {{ path }}</dt>
          <dd class="mt-1">{{ text }}</dd>
        </div>
      </dl>
      <h2 class="headline mt-8 text-4xl">What a story looks like</h2>
      <pre tabindex="0" class="mt-4 overflow-x-auto bg-white p-5 text-base leading-relaxed"><code>{{ example }}</code></pre>
      <p class="mt-5">
        Ask for each word in <code>blanks</code>, then put it wherever its <code>id</code> appears in
        <code>headline</code> and <code>parts</code>. If "a" or "an" comes right before a blank, change it to fit the
        player's word.
      </p>
    </div>
  </main>
</template>
