class JsonWebToken
  ALGORITHM = "HS256"
  EXPIRY = 7.days

  class << self
    def encode(user_id:, email:, type: "access")
      payload = {
        sub: user_id,
        email: email,
        type: type,
        exp: EXPIRY.from_now.to_i
      }
      JWT.encode(payload, secret, ALGORITHM)
    end

    def decode(token)
      payload, = JWT.decode(token, secret, true, algorithm: ALGORITHM)
      payload.with_indifferent_access
    rescue JWT::DecodeError
      nil
    end

    def secret
      ENV.fetch("JWT_SECRET") do
        if Rails.env.development? || Rails.env.test?
          "meetnotes-dev-jwt-secret-change-me"
        else
          raise KeyError, "JWT_SECRET environment variable is required"
        end
      end
    end
  end
end
