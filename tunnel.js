const localtunnel = require('localtunnel');
const fs = require('fs');

(async () => {
  try {
    console.log('Starting tunnel on port 8080...');
    const tunnel = await localtunnel({ port: 8080 });
    
    console.log('Tunnel is open at:', tunnel.url);
    
    // Write URL to file
    fs.writeFileSync('url.txt', tunnel.url);
    
    tunnel.on('close', () => {
      console.log('Tunnel closed');
    });
  } catch (err) {
    console.error('Error starting tunnel:', err);
    fs.writeFileSync('url.txt', 'error: ' + err.message);
  }
})();
