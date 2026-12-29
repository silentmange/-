import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code = readFileSync(new URL('../fit/retail-messenger.js', import.meta.url), 'utf8');

function harness(search = '', clipboard = {writeText: async () => {}}, wa = 'https://wa.me/995599979565') {
  const locals = {};
  const anchor = (id, href, label) => ({
    id, href, nodes: [{nodeValue:label}], rel:'', closest:()=>null,
    hasAttribute:()=>false
  });
  const retail = anchor('retail', 'https://wa.me/995599979565', 'WhatsApp');
  const corporate = anchor('corp', 'https://wa.me/995599726006', 'WhatsApp');
  const phone = anchor('phone', 'tel:+995599979565', 'Call');
  const quote = anchor('whatsapp', 'https://wa.me/995599979565?text=do-not-share', 'Request');
  const faq = {nodes:[{nodeValue:'Message via WhatsApp'}]};
  locals['retail-copy-quote']={};
  locals['retail-quote-text']={value:'',hidden:true,focus(){this.focused=true},select(){this.selected=true}};
  locals['retail-copy-status']={textContent:''};
  const document={
    querySelectorAll(selector) {
      if(selector==='a[href]')return [retail,corporate,phone,quote];
      if(selector==='#faq, #order')return [faq];return [];
    },
    createTreeWalker(root){let i=0;return {currentNode:null,nextNode(){this.currentNode=root.nodes[i++];return !!this.currentNode}}},
    addEventListener(){},getElementById:id=>locals[id]
  };
  const window={moargeMetrics:{sourceNote:en=>en?'\nSource: moarge.ge':'\nწყარო: moarge.ge'}};
  vm.runInNewContext(code,{document,window,NodeFilter:{SHOW_TEXT:4},URL,URLSearchParams,location:{pathname:'/',search},navigator:{clipboard},wa});
  return {...window.moargeRetailMessenger,retail,corporate,phone,quote,faq,locals};
}

const website=harness();
assert.equal(website.affected('https://wa.me/995599979565?text=private'),true);
assert.equal(website.affected('https://wa.me/995599726006'),false);
assert.equal(website.affected('https://wa.me.evil.example/995599979565'),false);
assert.equal(website.destination('quote'),'https://m.me/moargeauto?ref=moarge_website_quote');
website.refresh();website.refresh();
assert.equal(website.retail.href,'https://m.me/moargeauto?ref=moarge_website_contact');
assert.equal(website.retail.nodes[0].nodeValue,'Messenger');
assert.equal(website.corporate.href,'https://wa.me/995599726006');
assert.equal(website.corporate.nodes[0].nodeValue,'WhatsApp');
assert.equal(website.phone.href,'tel:+995599979565');
assert.ok(website.quote.href.includes('do-not-share')); // quote prepared separately below
assert.equal(website.faq.nodes[0].nodeValue,'Message via Messenger');

let copied='';
const paid=harness('?from=meta-paid',{writeText:async text=>{copied=text}});
paid.prepareQuote(paid.quote,'Example vehicle and material',true);
assert.equal(paid.quote.href,'https://m.me/moargeauto?ref=moarge_meta_paid_quote');
assert.equal(paid.locals['retail-quote-text'].value,'Example vehicle and material\nSource: moarge.ge');
assert.equal(copied,''); // no clipboard action until user clicks
await paid.locals['retail-copy-quote'].onclick();
assert.equal(copied,'Example vehicle and material\nSource: moarge.ge');
assert.match(paid.locals['retail-copy-status'].textContent,/Copied/);

const fallback=harness('',{writeText:async()=>{throw Error('No permission')}});
fallback.prepareQuote(fallback.quote,'Example request',false);
await fallback.locals['retail-copy-quote'].onclick();
assert.equal(fallback.locals['retail-quote-text'].hidden,false);
assert.equal(fallback.locals['retail-quote-text'].selected,true);
assert.equal(fallback.locals['retail-quote-text'].value,'Example request\nწყარო: moarge.ge');

const unaffected=harness('',undefined,'https://wa.me/995599726006');
unaffected.refresh();
assert.equal(unaffected.faq.nodes[0].nodeValue,'Message via WhatsApp');
console.log('Retail Messenger route, privacy, copy, fallback and unaffected contacts passed.');
