export const handler = async (event) => {
  const reply = (statusCode, body) => ({statusCode, headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify(body)});
  if(event.httpMethod !== 'POST') return reply(405,{success:false});
  try {
    const {participantToken} = JSON.parse(event.body || '{}');
    if(typeof participantToken !== 'string' || !/^[a-zA-Z0-9-]{16,100}$/.test(participantToken)) return reply(400,{success:false});
    const {SURVEY_API_URL,SURVEY_API_KEY} = process.env;
    if(!SURVEY_API_URL || !SURVEY_API_KEY) throw Error('Missing configuration');
    const response = await fetch(SURVEY_API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({participantToken,apiKey:SURVEY_API_KEY}),redirect:'follow',signal:AbortSignal.timeout(25000)});
    if(!response.ok) throw Error('Upstream HTTP '+response.status);
    const result = await response.json();
    if(result.success !== true || typeof result.url !== 'string' || !/^https:\/\/docs\.google\.com\/forms\/d\/e\/[A-Za-z0-9_-]+\/viewform$/.test(result.url)) throw Error('Invalid upstream response');
    return reply(200,{success:true,url:result.url});
  } catch(error) { console.error('Allocation failed:',error.message); return reply(502,{success:false,message:'Unable to load survey. Please try again.'}); }
};
