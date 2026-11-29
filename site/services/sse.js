'use strict';

const { StringDecoder } = require('node:string_decoder');

async function* readSseData(stream) {
  const decoder = new StringDecoder('utf8');
  let pending = '';
  let data = [];

  function* readLines(text) {
    const lines = (pending + text).split(/\r\n|\r(?!$)|\n/);
    pending = lines.pop();
    for (const line of lines) {
      if (!line) {
        if (data.length) yield data.join('\n');
        data = [];
      } else if (line.startsWith('data:')) {
        data.push(line.slice(5).replace(/^ /, ''));
      }
    }
  }

  for await (const chunk of stream) yield* readLines(decoder.write(chunk));
  yield* readLines(decoder.end() + '\n\n');
}

module.exports = { readSseData };
