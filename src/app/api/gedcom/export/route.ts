import { getFamilyData } from '@/lib/db';
import { generateGedcom } from '@/lib/gedcom';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const gedcom = generateGedcom(getFamilyData());
  return new Response(gedcom, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': 'attachment; filename="family-gedcom.ged"',
    },
  });
}
