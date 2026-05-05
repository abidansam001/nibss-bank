'use strict';

const axios = require('axios');

axios.post('https://nibssbyphoenix.onrender.com/api/fintech/onboard', {
  name: 'PhoenixTrust Bank',
  email: 'abidansamson19@gmail.com',
}, {
  headers: { 'Content-Type': 'application/json' },
  timeout: 120000,
})
.then(r => {
  console.log('\n✅  Success!\n');
  console.log(JSON.stringify(r.data, null, 2));
  console.log('\n📧  Check your email for API credentials.\n');
})
.catch(e => {
  if (e.response) {
    console.error('\n❌  HTTP', e.response.status);
    console.error(JSON.stringify(e.response.data, null, 2));
  } else {
    console.error('\n❌ ', e.message);
  }
});