import { reportSchema, requestSchema } from '../schemas';

const report = {
  type: 'flood',
  photos: [{ uri: 'file:///a.jpg', width: 1600, height: 1200 }],
  lat: 14.65,
  lng: 121.03,
  locationLabel: 'Creekside Rd., near the chapel',
  purokId: 'p-si-3',
  householdsAffected: 12,
  description: 'Water is waist-deep near the creek; two families trapped.',
};

const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => String(i.path[0]));

describe('reportSchema (objective 2.1)', () => {
  it('accepts a complete report', () => {
    expect(reportSchema.safeParse(report).success).toBe(true);
  });

  it('accepts a report without GPS (typed location only)', () => {
    expect(reportSchema.safeParse({ ...report, lat: null, lng: null }).success).toBe(true);
  });

  it('requires a 20+ character description', () => {
    expect(paths(reportSchema.safeParse({ ...report, description: 'Flooded' }))).toContain(
      'description',
    );
  });

  it('requires at least one photo', () => {
    expect(paths(reportSchema.safeParse({ ...report, photos: [] }))).toContain('photos');
  });

  it('caps photos at 5', () => {
    const photos = Array.from({ length: 6 }, (_, i) => ({
      uri: `file:///${i}.jpg`,
      width: 1,
      height: 1,
    }));
    expect(paths(reportSchema.safeParse({ ...report, photos }))).toContain('photos');
  });

  it('requires type, location label and households', () => {
    const r = reportSchema.safeParse({
      ...report,
      type: undefined,
      locationLabel: '',
      householdsAffected: undefined,
    });
    expect(paths(r)).toEqual(
      expect.arrayContaining(['type', 'locationLabel', 'householdsAffected']),
    );
  });

  it('rejects unknown incident types', () => {
    expect(paths(reportSchema.safeParse({ ...report, type: 'zombies' }))).toContain('type');
  });
});

describe('requestSchema (objective 2.2)', () => {
  const request = {
    category: 'food_water',
    urgency: 'urgent',
    householdMembers: 4,
    vulnerableMembers: 1,
    details: '',
    incidentId: null,
  };

  it('accepts a complete request', () => {
    expect(requestSchema.safeParse(request).success).toBe(true);
  });

  it('requires a category', () => {
    expect(paths(requestSchema.safeParse({ ...request, category: undefined }))).toContain(
      'category',
    );
  });

  it('needs at least one household member', () => {
    expect(paths(requestSchema.safeParse({ ...request, householdMembers: 0 }))).toContain(
      'householdMembers',
    );
  });

  it('does not allow more vulnerable members than members', () => {
    expect(
      paths(requestSchema.safeParse({ ...request, householdMembers: 2, vulnerableMembers: 3 })),
    ).toContain('vulnerableMembers');
  });
});
