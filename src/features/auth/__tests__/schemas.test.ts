import {
  loginSchema,
  passwordStrength,
  REGISTER_STEPS,
  registerSchema,
  registerStepOf,
} from '../schemas';

const baseResident = {
  role: 'resident' as const,
  fullName: 'Juan Dela Cruz',
  mobile: '0917 555 0142',
  email: '',
  barangayId: 'b-san-isidro',
  purokId: 'p-si-3',
  address: '14 Creekside Rd.',
  householdMembers: 4,
  vulnerableMembers: 1,
  prefersSms: false,
  password: 'password123',
  confirmPassword: 'password123',
  consent: true,
};

const fieldErrors = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => String(i.path[0]));

describe('loginSchema', () => {
  it.each(['juan@email.com', '09171234567', '+63 917 123 4567', '0917-123-4567'])(
    'accepts %s',
    (identifier) => {
      expect(loginSchema.safeParse({ identifier, password: 'x' }).success).toBe(true);
    },
  );

  it.each(['juan', '12345', '08171234567', '+1 415 555 0100'])('rejects %s', (identifier) => {
    expect(fieldErrors(loginSchema.safeParse({ identifier, password: 'x' }))).toContain(
      'identifier',
    );
  });

  it('requires a password', () => {
    expect(
      fieldErrors(loginSchema.safeParse({ identifier: 'juan@email.com', password: '' })),
    ).toContain('password');
  });
});

describe('registerSchema', () => {
  it('accepts a complete resident', () => {
    expect(registerSchema.safeParse(baseResident).success).toBe(true);
  });

  it('requires purok and address for residents', () => {
    const r = registerSchema.safeParse({ ...baseResident, purokId: '', address: '' });
    expect(fieldErrors(r)).toEqual(expect.arrayContaining(['purokId', 'address']));
  });

  it('lets donors skip purok and address', () => {
    const r = registerSchema.safeParse({
      ...baseResident,
      role: 'donor',
      donorType: 'individual',
      purokId: '',
      address: '',
    });
    expect(r.success).toBe(true);
  });

  it('enforces the PH mobile format', () => {
    expect(fieldErrors(registerSchema.safeParse({ ...baseResident, mobile: '12345' }))).toContain(
      'mobile',
    );
    expect(registerSchema.safeParse({ ...baseResident, mobile: '+63 917 555 0142' }).success).toBe(
      true,
    );
  });

  it('requires RA 10173 consent', () => {
    expect(fieldErrors(registerSchema.safeParse({ ...baseResident, consent: false }))).toContain(
      'consent',
    );
  });

  it('requires a full name and an 8+ character password', () => {
    const r = registerSchema.safeParse({ ...baseResident, fullName: 'Juan', password: 'short' });
    expect(fieldErrors(r)).toEqual(expect.arrayContaining(['fullName', 'password']));
  });

  it('only allows resident or donor roles', () => {
    expect(registerSchema.safeParse({ ...baseResident, role: 'admin' }).success).toBe(false);
  });

  it('validates an optional email when given', () => {
    expect(
      fieldErrors(registerSchema.safeParse({ ...baseResident, email: 'not-an-email' })),
    ).toContain('email');
  });

  it('requires the password to be typed twice, identically', () => {
    expect(
      fieldErrors(registerSchema.safeParse({ ...baseResident, confirmPassword: '' })),
    ).toContain('confirmPassword');
    expect(
      fieldErrors(registerSchema.safeParse({ ...baseResident, confirmPassword: 'password124' })),
    ).toEqual(['confirmPassword']);
  });

  it('flags resident-only fields even while later steps are still empty', () => {
    // Step 2 validates before step 3 is filled in: purok must still be caught.
    const r = registerSchema.safeParse({
      ...baseResident,
      purokId: '',
      password: '',
      confirmPassword: '',
      consent: false,
    });
    expect(fieldErrors(r)).toContain('purokId');
  });
});

describe('role-specific requirements', () => {
  const baseDonor = { ...baseResident, role: 'donor' as const, purokId: '', address: '' };

  it('asks residents for a household of at least one, with no more vulnerable than members', () => {
    expect(
      fieldErrors(registerSchema.safeParse({ ...baseResident, householdMembers: 0 })),
    ).toContain('householdMembers');
    expect(
      fieldErrors(registerSchema.safeParse({ ...baseResident, householdMembers: undefined })),
    ).toContain('householdMembers');
    expect(
      fieldErrors(
        registerSchema.safeParse({ ...baseResident, householdMembers: 2, vulnerableMembers: 3 }),
      ),
    ).toEqual(['vulnerableMembers']);
  });

  it('asks donors whether they give as an individual or an organization', () => {
    expect(fieldErrors(registerSchema.safeParse(baseDonor))).toEqual(['donorType']);
    expect(registerSchema.safeParse({ ...baseDonor, donorType: 'individual' }).success).toBe(true);
  });

  it('requires an organization name only from organization donors', () => {
    const org = { ...baseDonor, donorType: 'organization' as const, email: 'hi@rotary.ph' };
    expect(fieldErrors(registerSchema.safeParse({ ...org, organizationName: '' }))).toEqual([
      'organizationName',
    ]);
    expect(fieldErrors(registerSchema.safeParse({ ...org, organizationName: '  A ' }))).toEqual([
      'organizationName',
    ]);
    expect(
      registerSchema.safeParse({ ...org, organizationName: 'Rotary Club', email: 'hi@rotary.ph' })
        .success,
    ).toBe(true);
  });

  it('asks only organization donors for an email', () => {
    const org = {
      ...baseDonor,
      donorType: 'organization' as const,
      organizationName: 'Rotary Club',
    };
    expect(fieldErrors(registerSchema.safeParse({ ...org, email: '' }))).toEqual(['email']);
    expect(
      registerSchema.safeParse({ ...baseDonor, donorType: 'individual', email: '' }).success,
    ).toBe(true);
    expect(registerSchema.safeParse({ ...baseResident, email: '' }).success).toBe(true);
  });

  it("ignores the other role's fields", () => {
    // A resident who toggled through "organization" before switching back.
    expect(
      registerSchema.safeParse({ ...baseResident, donorType: 'organization', organizationName: '' })
        .success,
    ).toBe(true);
    // A donor whose household counter was left at 0.
    expect(
      registerSchema.safeParse({ ...baseDonor, donorType: 'individual', householdMembers: 0 })
        .success,
    ).toBe(true);
  });
});

describe('REGISTER_STEPS', () => {
  it('puts every form field on exactly one step', () => {
    const fields = REGISTER_STEPS.flatMap((s) => [...s.fields]).sort();
    const allFields = { ...baseResident, donorType: 'individual', organizationName: '' };
    expect(fields).toEqual(Object.keys(allFields).sort());
  });

  it('maps fields (including server-only names) to their step', () => {
    expect(registerStepOf('mobile')).toBe(0);
    expect(registerStepOf('purokId')).toBe(1);
    expect(registerStepOf('confirmPassword')).toBe(2);
    expect(registerStepOf('privacyConsentAt')).toBe(-1);
  });
});

describe('passwordStrength', () => {
  it('scores from weak to strong', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('abc')).toBe(1);
    expect(passwordStrength('password1')).toBe(2);
    expect(passwordStrength('Password12')).toBe(3);
    expect(passwordStrength('Correct-Horse-9')).toBe(4);
  });
});
