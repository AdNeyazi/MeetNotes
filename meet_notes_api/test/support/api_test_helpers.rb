module ApiTestHelpers
  def register_user(email: "user-#{SecureRandom.hex(4)}@example.com", password: "secret123", name: "Test User")
    post api_auth_register_path,
         params: { email: email, password: password, name: name },
         as: :json
    response.parsed_body
  end

  def register_user!(email: "user-#{SecureRandom.hex(4)}@example.com", password: "secret123", name: "Test User")
    body = register_user(email: email, password: password, name: name)
    assert_response :success
    body
  end

  def login_user(email:, password:)
    post api_auth_login_path, params: { email: email, password: password }, as: :json
    response.parsed_body
  end

  def bearer(token)
    { Authorization: "Bearer #{token}" }
  end

  def session_payload(overrides = {})
    {
      title: "TEST Meeting",
      participants: "Alice, Bob",
      date: "2026-07-05",
      mode: "audio",
      duration_sec: 90,
      duration_label: "01:30",
      transcript: "We need to finish the API.",
      notes: { requirements: ["Finish API"], action_items: ["Ship by Friday"] }
    }.merge(overrides)
  end
end
