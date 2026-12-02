addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request))
})

async function handleRequest(request) {
  // Define the target URL to cloak: your dedicated PayGate API endpoint (required, never your own domain).
  // Get it free at https://paygate.to/white-label-api-custom-domain-guide/#dedicated-endpoint
  // The shared api.paygate.to no longer accepts requests.
  const targetUrl = 'https://api-yourshop-1a2b3c4d5e6f7a8b9c0d1e2f.paygate.to';
  
  // Modify the request URL to replace the worker's domain with the target domain
  const url = new URL(request.url);
  url.hostname = new URL(targetUrl).hostname;

  // Check if the path contains "wallet.php" and replace it with "custom-affiliate.php"
  if (url.pathname.includes('wallet.php')) {
    url.pathname = url.pathname.replace('/wallet.php', '/custom-affiliate.php');
  }

  // Affiliate wallets pay out to two wallets (the merchant's and yours), so their minimums and blockchain fees are higher than the default ones.
  // Serve the affiliate minimums and fees so plugins and tools show and enforce the right amounts; a payment below the affiliate minimum would get stuck.
  if (url.pathname.endsWith('/info.php')) {
    url.pathname = url.pathname.replace(/\/info\.php$/, '/aff-info.php');
  } else if (url.pathname.endsWith('/fees.php')) {
    url.pathname = url.pathname.replace(/\/fees\.php$/, '/aff-fees.php');
  }
if (!url.pathname.includes('process-payment.php')) {
  // Add the affiliate parameter to the URL while preserving the existing search params
  url.search += (url.search ? '&' : '') + 'affiliate=0x505e71695E9bc45943c58adEC1650577BcA68fD9&domain=checkout.example.com';
  
  // Set custom fees total should always be 0.99
  url.search += (url.search ? '&' : '') + 'affiliate_fee=0.01';
  url.search += (url.search ? '&' : '') + 'merchant_fee=0.98';
}
  
  // Create a modified request with the updated URL
  const modifiedRequest = new Request(url.toString(), {
  method: request.method,
  headers: {
    ...Object.fromEntries(request.headers),
    'PGTO-IPCountry': request.cf?.country || 'XX'
  },
  body: request.body ? request.clone().body : null,
  redirect: 'manual'
});


  // Make a request to the target URL
  const response = await fetch(modifiedRequest);
  
  if (response.status >= 300 && response.status < 400) {
    return response;
  }

  // If the response status code is in the 40X range, redirect to custom error page https://www.example.com/error
  if (response.status >= 400) {
    return Response.redirect('https://www.example.com/error', 302);
  }

  // Clone the response to modify headers
  const modifiedResponse = new Response(response.body, response);

  // Set headers to cloak the origin
  modifiedResponse.headers.set('Access-Control-Allow-Origin', '*');

  return modifiedResponse;
}
