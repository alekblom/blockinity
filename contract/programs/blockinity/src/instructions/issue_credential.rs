use anchor_lang::prelude::*;
use crate::error::BlockinityError;
use crate::state::{Credential, IssuerAuthority, MAX_CREDENTIAL_TYPE, WALLET_OWNERSHIP, STATUS_VERIFIED};

#[derive(Accounts)]
#[instruction(credential_type: u8)]
pub struct IssueCredential<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Credential::INIT_SPACE,
        seeds = [b"credential", wallet.key().as_ref(), &[credential_type]],
        bump,
    )]
    pub credential: Account<'info, Credential>,

    #[account(
        mut,
        seeds = [b"issuer", authority.key().as_ref()],
        bump = issuer_authority.bump,
        has_one = authority,
    )]
    pub issuer_authority: Account<'info, IssuerAuthority>,

    #[account(mut)]
    pub authority: Signer<'info>,

    /// CHECK: Wallet receiving the credential — no signature needed
    pub wallet: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<IssueCredential>,
    credential_type: u8,
    threshold: u64,
    value: u64,
    expires_at: i64,
    metadata: Vec<u8>,
) -> Result<()> {
    require!(
        credential_type <= MAX_CREDENTIAL_TYPE,
        BlockinityError::InvalidCredentialType
    );
    require!(
        credential_type != WALLET_OWNERSHIP,
        BlockinityError::WalletOwnershipSelfAttestOnly
    );
    require!(
        value >= threshold,
        BlockinityError::BelowThreshold
    );
    require!(
        metadata.len() <= 128,
        BlockinityError::MetadataTooLong
    );

    let credential = &mut ctx.accounts.credential;
    credential.wallet = ctx.accounts.wallet.key();
    credential.issuer = ctx.accounts.authority.key();
    credential.credential_type = credential_type;
    credential.status = STATUS_VERIFIED;
    credential.threshold = threshold;
    credential.value = value;
    credential.expires_at = expires_at;
    credential.bump = ctx.bumps.credential;
    credential.metadata = metadata;

    let clock = Clock::get()?;
    credential.verified_at = clock.unix_timestamp;

    let issuer = &mut ctx.accounts.issuer_authority;
    issuer.credentials_issued = issuer
        .credentials_issued
        .checked_add(1)
        .ok_or(BlockinityError::ArithmeticOverflow)?;

    msg!(
        "Credential issued: type={}, wallet={}, issuer={}",
        credential_type,
        ctx.accounts.wallet.key(),
        ctx.accounts.authority.key()
    );
    Ok(())
}
